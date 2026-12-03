package gs_vision.repository;

import com.google.api.core.ApiFuture;
import com.google.cloud.firestore.*;
import gs_vision.model.Product;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutionException;

@Slf4j
@Repository
public class ProductRepository {

    private static final String COLLECTION_NAME = "products";
    private static final long CACHE_TTL_MS = 30_000L;
    private final Firestore firestore;
    private volatile List<Product> allCache;
    private volatile long allCacheAtMs = 0L;

    public ProductRepository(Firestore firestore) {
        this.firestore = firestore;
    }

    public void evictCache() {
        allCache = null;
        allCacheAtMs = 0L;
    }

    public Product save(Product product) throws ExecutionException, InterruptedException {
        DocumentReference docRef = firestore.collection(COLLECTION_NAME).document(product.getProductId());
        docRef.set(product).get();
        evictCache();
        return product;
    }

    public Optional<Product> findById(String productId) throws ExecutionException, InterruptedException {
        DocumentSnapshot snapshot = firestore.collection(COLLECTION_NAME).document(productId).get().get();
        if (snapshot.exists()) {
            return Optional.ofNullable(snapshot.toObject(Product.class));
        }
        return Optional.empty();
    }

    public Optional<Product> findByProductCode(String productCode) throws ExecutionException, InterruptedException {
        QuerySnapshot query = firestore.collection(COLLECTION_NAME)
                .whereEqualTo("productCode", productCode)
                .limit(1)
                .get().get();
        if (!query.isEmpty()) {
            return Optional.ofNullable(query.getDocuments().get(0).toObject(Product.class));
        }
        return Optional.empty();
    }

    public List<Product> findAll() throws ExecutionException, InterruptedException {
        long now = System.currentTimeMillis();
        List<Product> cached = allCache;
        if (cached != null && (now - allCacheAtMs) < CACHE_TTL_MS) {
            return new ArrayList<>(cached);
        }
        List<Product> products = new ArrayList<>();
        ApiFuture<QuerySnapshot> future = firestore.collection(COLLECTION_NAME).get();
        for (QueryDocumentSnapshot document : future.get().getDocuments()) {
            products.add(document.toObject(Product.class));
        }
        allCache = List.copyOf(products);
        allCacheAtMs = System.currentTimeMillis();
        return products;
    }

    public long count() throws ExecutionException, InterruptedException {
        return firestore.collection(COLLECTION_NAME).get().get().size();
    }
}
