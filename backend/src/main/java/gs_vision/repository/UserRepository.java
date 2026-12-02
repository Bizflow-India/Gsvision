package gs_vision.repository;

import com.google.cloud.firestore.DocumentReference;
import com.google.cloud.firestore.DocumentSnapshot;
import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.QuerySnapshot;
import gs_vision.model.UserAccount;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.concurrent.ExecutionException;

@Slf4j
@Repository
public class UserRepository {

    private static final String COLLECTION_NAME = "users";
    private final Firestore firestore;

    public UserRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public UserAccount save(UserAccount user) throws ExecutionException, InterruptedException {
        DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(user.getUid());
        docRef.set(user).get();
        return user;
    }

    public Optional<UserAccount> findByUid(String uid) throws ExecutionException, InterruptedException {
        DocumentSnapshot snapshot = firestore.collection(COLLECTION_NAME).document(uid).get().get();
        if (snapshot.exists()) {
            return Optional.ofNullable(snapshot.toObject(UserAccount.class));
        }
        return Optional.empty();
    }

    public Optional<UserAccount> findByEmail(String email) throws ExecutionException, InterruptedException {
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("email", email)
                .limit(1)
                .get().get();
        if (!query.isEmpty()) {
            return Optional.ofNullable(query.getDocuments().get(0).toObject(UserAccount.class));
        }
        return Optional.empty();
    }
}
