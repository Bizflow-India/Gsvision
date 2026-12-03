package gs_vision.repository;

import com.google.api.core.ApiFuture;
import com.google.cloud.firestore.*;
import gs_vision.model.Dealer;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

@Slf4j
@Repository
public class DealerRepository {

    private static final String COLLECTION_NAME = "dealers";
    private final Firestore firestore;

    public DealerRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public Dealer save(Dealer dealer) throws ExecutionException, InterruptedException {
        DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(dealer.getDealerId());
        docRef.set(dealer).get();
        return dealer;
    }

    public Optional<Dealer> findById(String dealerId) throws ExecutionException, InterruptedException {
        DocumentSnapshot snapshot = firestore.collection(COLLECTION_NAME).document(dealerId).get().get();
        if (snapshot.exists()) {
            return Optional.ofNullable(snapshot.toObject(Dealer.class));
        }
        return Optional.empty();
    }

    public Optional<Dealer> findByEmail(String email) throws ExecutionException, InterruptedException {
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("email", email)
                .limit(1)
                .get().get();
        if (!query.isEmpty()) {
            return Optional.ofNullable(query.getDocuments().get(0).toObject(Dealer.class));
        }
        return Optional.empty();
    }

    public Optional<Dealer> findByDealerCode(String dealerCode) throws ExecutionException, InterruptedException {
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("dealerCode", dealerCode)
                .limit(1)
                .get().get();
        if (!query.isEmpty()) {
            return Optional.ofNullable(query.getDocuments().get(0).toObject(Dealer.class));
        }
        return Optional.empty();
    }

    public List<Dealer> findAll() throws ExecutionException, InterruptedException {
        List<Dealer> dealers = new ArrayList<>();
        ApiFuture<QuerySnapshot> future = firestore.collection(COLLECTION_NAME).get();
        for (QueryDocumentSnapshot document : future.get().getDocuments()) {
            dealers.add(document.toObject(Dealer.class));
        }
        return dealers;
    }

    public long count() throws ExecutionException, InterruptedException {
        return firestore.collection(COLLECTION_NAME).count().get().get().getCount();
    }
}
