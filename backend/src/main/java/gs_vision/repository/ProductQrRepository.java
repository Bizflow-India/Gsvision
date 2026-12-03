package gs_vision.repository;

import com.google.cloud.firestore.*;
import gs_vision.model.ProductQrCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

@Slf4j
@Repository
public class ProductQrRepository {

    public static final String COLLECTION_NAME = "product_qr_inventory";
    private static final long CACHE_TTL_MS = 20_000L;
    private final Firestore firestore;
    private volatile List<ProductQrCode> allUnfilteredCache;
    private volatile long allUnfilteredCacheAtMs = 0L;
    private volatile List<ProductQrCode> summaryCache;
    private volatile long summaryCacheAtMs = 0L;

    public ProductQrRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public void evictCache() {
        allUnfilteredCache = null;
        allUnfilteredCacheAtMs = 0L;
        summaryCache = null;
        summaryCacheAtMs = 0L;
    }

    public ProductQrCode save(ProductQrCode qr) throws ExecutionException, InterruptedException {
        DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(qr.getQrId());
        docRef.set(qr).get();
        evictCache();
        return qr;
    }

    /**
     * Batch save multiple ProductQrCodes respecting Firestore's 500-write limit per batch.
     */
    public List<ProductQrCode> saveAll(List<ProductQrCode> qrList) throws ExecutionException, InterruptedException {
        if (qrList == null || qrList.isEmpty()) {
            return List.of();
        }

        final int CHUNK_SIZE = 400; // Safe threshold well within 500 write limit
        for (int i = 0; i < qrList.size(); i += CHUNK_SIZE) {
            int end = Math.min(i + CHUNK_SIZE, qrList.size());
            List<ProductQrCode> chunk = qrList.subList(i, end);

            WriteBatch batch = firestore.batch();
            for (ProductQrCode qr : chunk) {
                DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(qr.getQrId());
                batch.set(docRef, qr);
            }
            batch.commit().get();
        }
        evictCache();
        return qrList;
    }

    public Optional<ProductQrCode> findById(String qrId) throws ExecutionException, InterruptedException {
        if (qrId == null || qrId.isBlank()) return Optional.empty();
        DocumentSnapshot snapshot = firestore.collection(COLLECTION_NAME).document(qrId.trim()).get().get();
        if (snapshot.exists()) {
            return Optional.ofNullable(snapshot.toObject(ProductQrCode.class));
        }
        return Optional.empty();
    }

    public Optional<ProductQrCode> findByQrToken(String qrToken) throws ExecutionException, InterruptedException {
        if (qrToken == null || qrToken.isBlank()) return Optional.empty();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("qrToken", qrToken.trim())
                .limit(1)
                .get().get();
        if (!query.isEmpty()) {
            return Optional.ofNullable(query.getDocuments().get(0).toObject(ProductQrCode.class));
        }
        return Optional.empty();
    }

    public List<ProductQrCode> findByProductId(String productId) throws ExecutionException, InterruptedException {
        List<ProductQrCode> list = new ArrayList<>();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("productId", productId)
                .get().get();
        for (QueryDocumentSnapshot doc : query.getDocuments()) {
            list.add(doc.toObject(ProductQrCode.class));
        }
        return list;
    }

    public List<ProductQrCode> findAvailableByProductId(String productId) throws ExecutionException, InterruptedException {
        List<ProductQrCode> all = findByProductId(productId);
        List<ProductQrCode> available = new ArrayList<>();
        for (ProductQrCode qr : all) {
            if ("VOID".equalsIgnoreCase(qr.getStatus()) || "ALLOCATED".equalsIgnoreCase(qr.getStatus())) {
                continue;
            }
            int total = qr.getTotalQuantity() > 0 ? qr.getTotalQuantity() : 1;
            int alloc = qr.getAllocatedQuantity();
            int avail = (alloc >= total) ? 0 :
                        (qr.getAvailableQuantity() > 0 ? qr.getAvailableQuantity() : (total - alloc));
            if (avail > 0) {
                qr.setTotalQuantity(total);
                qr.setAllocatedQuantity(alloc);
                qr.setAvailableQuantity(avail);
                available.add(qr);
            }
        }
        // Sort: largest available stock first, so batches with 100 or 10 units appear before 1-unit records
        available.sort((a, b) -> Integer.compare(b.getAvailableQuantity(), a.getAvailableQuantity()));
        return available;
    }

    public List<ProductQrCode> findByStatus(String status) throws ExecutionException, InterruptedException {
        List<ProductQrCode> list = new ArrayList<>();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("status", status)
                .get().get();
        for (QueryDocumentSnapshot doc : query.getDocuments()) {
            list.add(doc.toObject(ProductQrCode.class));
        }
        return list;
    }

    public List<ProductQrCode> findAll(String search, String productId, String status, int limit)
            throws ExecutionException, InterruptedException {
        boolean isUnfilteredLarge = (productId == null || productId.isBlank())
                && (status == null || status.isBlank())
                && limit >= 2000;
        if (isUnfilteredLarge) {
            long now = System.currentTimeMillis();
            List<ProductQrCode> cached = allUnfilteredCache;
            if (cached != null && (now - allUnfilteredCacheAtMs) < CACHE_TTL_MS) {
                if (search == null || search.isBlank()) {
                    return new ArrayList<>(cached);
                }
                List<ProductQrCode> filtered = new ArrayList<>();
                for (ProductQrCode qr : cached) {
                    if (matchesSearch(qr, search)) {
                        filtered.add(qr);
                    }
                }
                return filtered;
            }
        }

        List<ProductQrCode> list = new ArrayList<>();
        Query query = firestore.collection(COLLECTION_NAME);

        if (productId != null && !productId.isBlank()) {
            query = query.whereEqualTo("productId", productId);
        }
        if (status != null && !status.isBlank()) {
            query = query.whereEqualTo("status", status.toUpperCase());
        }

        query = query.limit(Math.min(limit, 2000));
        QuerySnapshot querySnapshot = query.get().get();

        List<ProductQrCode> unfilteredSnapshot = isUnfilteredLarge ? new ArrayList<>() : null;
        for (QueryDocumentSnapshot doc : querySnapshot.getDocuments()) {
            ProductQrCode qr = doc.toObject(ProductQrCode.class);
            // Normalize quantities if reading legacy records
            if (qr.getTotalQuantity() <= 0) {
                qr.setTotalQuantity(1);
                qr.setAllocatedQuantity("ALLOCATED".equalsIgnoreCase(qr.getStatus()) ? 1 : 0);
                qr.setAvailableQuantity("ALLOCATED".equalsIgnoreCase(qr.getStatus()) ? 0 : 1);
            }
            if (unfilteredSnapshot != null) {
                unfilteredSnapshot.add(qr);
            }
            if (matchesSearch(qr, search)) {
                list.add(qr);
            }
        }
        if (unfilteredSnapshot != null) {
            allUnfilteredCache = List.copyOf(unfilteredSnapshot);
            allUnfilteredCacheAtMs = System.currentTimeMillis();
        }
        return list;
    }

    private boolean matchesSearch(ProductQrCode qr, String search) {
        if (search == null || search.isBlank()) return true;
        String s = search.trim().toLowerCase();
        return (qr.getQrId() != null && qr.getQrId().toLowerCase().contains(s)) ||
               (qr.getQrToken() != null && qr.getQrToken().toLowerCase().contains(s)) ||
               (qr.getProductModel() != null && qr.getProductModel().toLowerCase().contains(s)) ||
               (qr.getProductName() != null && qr.getProductName().toLowerCase().contains(s)) ||
               (qr.getLotNumber() != null && qr.getLotNumber().toLowerCase().contains(s)) ||
               (qr.getDealerName() != null && qr.getDealerName().toLowerCase().contains(s)) ||
               (qr.getBatchId() != null && qr.getBatchId().toLowerCase().contains(s));
    }

    public long count() throws ExecutionException, InterruptedException {
        AggregateQuerySnapshot snapshot = firestore.collection(COLLECTION_NAME).count().get().get();
        return snapshot.getCount();
    }

    public long countByStatus(String status) throws ExecutionException, InterruptedException {
        AggregateQuerySnapshot snapshot = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("status", status)
                .count().get().get();
        return snapshot.getCount();
    }

    /**
     * Lightweight projection fetching only quantity/status fields for dashboard KPIs
     * without downloading large base64 qrCodeDataUrl strings.
     */
    public List<ProductQrCode> findBatchQuantitiesSummary(int limit)
            throws ExecutionException, InterruptedException {
        long now = System.currentTimeMillis();
        List<ProductQrCode> cached = summaryCache;
        if (cached != null && (now - summaryCacheAtMs) < CACHE_TTL_MS) {
            return new ArrayList<>(cached);
        }
        List<ProductQrCode> list = new ArrayList<>();
        Query query = firestore.collection(COLLECTION_NAME)
                .select("totalQuantity", "allocatedQuantity", "availableQuantity", "status")
                .limit(Math.min(limit, 5000));
        QuerySnapshot querySnapshot = query.get().get();

        for (QueryDocumentSnapshot doc : querySnapshot.getDocuments()) {
            ProductQrCode qr = doc.toObject(ProductQrCode.class);
            if (qr.getTotalQuantity() <= 0) {
                qr.setTotalQuantity(1);
                qr.setAllocatedQuantity("ALLOCATED".equalsIgnoreCase(qr.getStatus()) ? 1 : 0);
                qr.setAvailableQuantity("ALLOCATED".equalsIgnoreCase(qr.getStatus()) ? 0 : 1);
            }
            list.add(qr);
        }
        summaryCache = List.copyOf(list);
        summaryCacheAtMs = System.currentTimeMillis();
        return list;
    }
}
