package gs_vision.repository;

import com.google.api.core.ApiFuture;
import com.google.cloud.firestore.*;
import gs_vision.model.WarrantyClaim;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

@Slf4j
@Repository
public class WarrantyClaimRepository {

    private static final String COLLECTION_NAME = "warranty_claims";
    private static final long CACHE_TTL_MS = 20_000L;
    private final Firestore firestore;
    private volatile List<WarrantyClaim> allCache;
    private volatile long allCacheAtMs = 0L;

    public WarrantyClaimRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public void evictCache() {
        allCache = null;
        allCacheAtMs = 0L;
    }

    public WarrantyClaim save(WarrantyClaim claim) throws ExecutionException, InterruptedException {
        DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(claim.getClaimId());
        docRef.set(claim).get();
        evictCache();
        return claim;
    }

    public Optional<WarrantyClaim> findById(String claimId) throws ExecutionException, InterruptedException {
        DocumentSnapshot snapshot = firestore.collection(COLLECTION_NAME).document(claimId).get().get();
        if (snapshot.exists()) {
            return Optional.ofNullable(snapshot.toObject(WarrantyClaim.class));
        }
        return Optional.empty();
    }

    public List<WarrantyClaim> findByLotId(String lotId) throws ExecutionException, InterruptedException {
        List<WarrantyClaim> claims = new ArrayList<>();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("lotId", lotId)
                .get().get();
        for (QueryDocumentSnapshot document : query.getDocuments()) {
            claims.add(document.toObject(WarrantyClaim.class));
        }
        return claims;
    }

    public List<WarrantyClaim> findByDealerId(String dealerId) throws ExecutionException, InterruptedException {
        List<WarrantyClaim> claims = new ArrayList<>();
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("dealerId", dealerId)
                .get().get();
        for (QueryDocumentSnapshot document : query.getDocuments()) {
            claims.add(document.toObject(WarrantyClaim.class));
        }
        return claims;
    }

    public List<WarrantyClaim> findAll() throws ExecutionException, InterruptedException {
        long now = System.currentTimeMillis();
        List<WarrantyClaim> cached = allCache;
        if (cached != null && (now - allCacheAtMs) < CACHE_TTL_MS) {
            return new ArrayList<>(cached);
        }
        List<WarrantyClaim> claims = new ArrayList<>();
        ApiFuture<QuerySnapshot> future = firestore.collection(COLLECTION_NAME).get();
        for (QueryDocumentSnapshot document : future.get().getDocuments()) {
            claims.add(document.toObject(WarrantyClaim.class));
        }
        allCache = List.copyOf(claims);
        allCacheAtMs = System.currentTimeMillis();
        return claims;
    }

    public long count() throws ExecutionException, InterruptedException {
        return firestore.collection(COLLECTION_NAME).get().get().size();
    }
}
