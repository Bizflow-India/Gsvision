package gs_vision.repository;

import com.google.cloud.firestore.*;
import gs_vision.model.ProductWarranty;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

@Slf4j
@Repository
public class ProductWarrantyRepository {

    public static final String COLLECTION_NAME = "product_warranties";
    private final Firestore firestore;

    public ProductWarrantyRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public ProductWarranty save(ProductWarranty warranty) throws ExecutionException, InterruptedException {
        DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(warranty.getWarrantyId());
        docRef.set(warranty).get();
        return warranty;
    }

    public List<ProductWarranty> saveAll(List<ProductWarranty> warrantyList) throws ExecutionException, InterruptedException {
        if (warrantyList == null || warrantyList.isEmpty()) {
            return List.of();
        }

        final int CHUNK_SIZE = 400;
        for (int i = 0; i < warrantyList.size(); i += CHUNK_SIZE) {
            int end = Math.min(i + CHUNK_SIZE, warrantyList.size());
            List<ProductWarranty> chunk = warrantyList.subList(i, end);

            WriteBatch batch = firestore.batch();
            for (ProductWarranty w : chunk) {
                DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(w.getWarrantyId());
                batch.set(docRef, w);
            }
            batch.commit().get();
        }
        return warrantyList;
    }

    public Optional<ProductWarranty> findById(String warrantyId) throws ExecutionException, InterruptedException {
        DocumentSnapshot snapshot = firestore.collection(COLLECTION_NAME).document(warrantyId).get().get();
        if (snapshot.exists()) {
            return Optional.ofNullable(snapshot.toObject(ProductWarranty.class));
        }
        return Optional.empty();
    }

    public Optional<ProductWarranty> findByQrId(String qrId) throws ExecutionException, InterruptedException {
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("qrId", qrId)
                .limit(1)
                .get().get();
        if (!query.isEmpty()) {
            return Optional.ofNullable(query.getDocuments().get(0).toObject(ProductWarranty.class));
        }
        return Optional.empty();
    }

    public Optional<ProductWarranty> findByQrToken(String qrToken) throws ExecutionException, InterruptedException {
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("qrToken", qrToken)
                .limit(1)
                .get().get();
        if (!query.isEmpty()) {
            return Optional.ofNullable(query.getDocuments().get(0).toObject(ProductWarranty.class));
        }
        return Optional.empty();
    }

    public List<ProductWarranty> findByLotId(String lotId) throws ExecutionException, InterruptedException {
        List<ProductWarranty> list = new ArrayList<>();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("lotId", lotId)
                .get().get();
        for (QueryDocumentSnapshot doc : query.getDocuments()) {
            list.add(doc.toObject(ProductWarranty.class));
        }
        return list;
    }

    public List<ProductWarranty> findByDealerId(String dealerId) throws ExecutionException, InterruptedException {
        List<ProductWarranty> list = new ArrayList<>();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("dealerId", dealerId)
                .get().get();
        for (QueryDocumentSnapshot doc : query.getDocuments()) {
            list.add(doc.toObject(ProductWarranty.class));
        }
        return list;
    }

    public List<ProductWarranty> findAll(int limit) throws ExecutionException, InterruptedException {
        List<ProductWarranty> list = new ArrayList<>();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .limit(Math.min(limit, 2000))
                .get().get();
        for (QueryDocumentSnapshot doc : query.getDocuments()) {
            list.add(doc.toObject(ProductWarranty.class));
        }
        return list;
    }

    public long count() throws ExecutionException, InterruptedException {
        AggregateQuerySnapshot snapshot = firestore.collection(COLLECTION_NAME).count().get().get();
        return snapshot.getCount();
    }
}
