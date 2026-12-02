package gs_vision.controller;

import com.google.cloud.firestore.Firestore;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.concurrent.ExecutionException;

@RestController
public class TestController {

    private final Firestore firestore;

    public TestController(Firestore firestore) {
        this.firestore = firestore;
    }

    @GetMapping("/api/test/firebase")
    public String testFirebase() throws ExecutionException, InterruptedException {

        firestore.listCollections().iterator().hasNext();

        return "Firebase Firestore Connected Successfully!";
    }
}