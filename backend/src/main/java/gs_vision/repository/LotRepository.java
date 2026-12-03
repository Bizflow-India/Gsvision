package gs_vision.repository;

import com.google.api.core.ApiFuture;
import com.google.cloud.firestore.*;
import gs_vision.model.Lot;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

@Slf4j
@Repository
public class LotRepository {

    private static final String COLLECTION_NAME = "lots";
    private static final long CACHE_TTL_MS = 20_000L;
    private final Firestore firestore;
    private volatile List<Lot> allCache;
    private volatile long allCacheAtMs = 0L;

    public LotRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public void evictCache() {
        allCache = null;
        allCacheAtMs = 0L;
    }

    public Lot save(Lot lot) throws ExecutionException, InterruptedException {
        DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(lot.getLotId());
        docRef.set(lot).get();
        evictCache();
        return lot;
    }

    public Optional<Lot> findById(String lotId) throws ExecutionException, InterruptedException {
        DocumentSnapshot snapshot = firestore.collection(COLLECTION_NAME).document(lotId).get().get();
        if (snapshot.exists()) {
            return Optional.ofNullable(snapshot.toObject(Lot.class));
        }
        return Optional.empty();
    }

    public Optional<Lot> findByLotNumber(String lotNumber) throws ExecutionException, InterruptedException {
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("lotNumber", lotNumber)
                .limit(1)
                .get().get();
        if (!query.isEmpty()) {
            return Optional.ofNullable(query.getDocuments().get(0).toObject(Lot.class));
        }
        return Optional.empty();
    }

    public Optional<Lot> findByQrToken(String qrToken) throws ExecutionException, InterruptedException {
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("qrToken", qrToken)
                .limit(1)
                .get().get();
        if (!query.isEmpty()) {
            return Optional.ofNullable(query.getDocuments().get(0).toObject(Lot.class));
        }
        return Optional.empty();
    }

    public List<Lot> findByDealerId(String dealerId) throws ExecutionException, InterruptedException {
        List<Lot> lots = new ArrayList<>();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("dealerId", dealerId)
                .get().get();
        for (QueryDocumentSnapshot document : query.getDocuments()) {
            lots.add(document.toObject(Lot.class));
        }
        return lots;
    }

    public List<Lot> findAll() throws ExecutionException, InterruptedException {
        long now = System.currentTimeMillis();
        List<Lot> cached = allCache;
        if (cached != null && (now - allCacheAtMs) < CACHE_TTL_MS) {
            return new ArrayList<>(cached);
        }
        List<Lot> lots = new ArrayList<>();
        ApiFuture<QuerySnapshot> future = firestore.collection(COLLECTION_NAME).get();
        for (QueryDocumentSnapshot document : future.get().getDocuments()) {
            lots.add(document.toObject(Lot.class));
        }
        allCache = List.copyOf(lots);
        allCacheAtMs = System.currentTimeMillis();
        return lots;
    }

    public long count() throws ExecutionException, InterruptedException {
        return firestore.collection(COLLECTION_NAME).get().get().size();
    }
}
