package gs_vision;

import com.google.cloud.firestore.Firestore;
import gs_vision.config.SecurityConfig;
import gs_vision.config.WebMvcConfig;
import gs_vision.controller.RootHealthController;
import gs_vision.exception.GlobalExceptionHandler;
import gs_vision.security.FirebaseAuthFilter;
import gs_vision.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = RootHealthController.class)
@Import({SecurityConfig.class, FirebaseAuthFilter.class, WebMvcConfig.class, GlobalExceptionHandler.class})
class WebEndpointAndExceptionTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private Firestore firestore;

    @MockitoBean
    private JwtTokenProvider jwtTokenProvider;

    @Test
    void rootEndpoint_returnsJsonWithoutAuth() throws Exception {
        mockMvc.perform(get("/")
                        .accept("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("GS Vision API is running"))
                .andExpect(jsonPath("$.data.status").value("UP"))
                .andExpect(jsonPath("$.data.service").value("GS Vision API"))
                .andExpect(jsonPath("$.data.health").value("/health"))
                .andExpect(content().string(not(containsString("<ApiResponse"))));
    }

    @Test
    void healthEndpoint_returnsJsonUpStatusWithoutAuth() throws Exception {
        mockMvc.perform(get("/health")
                        .accept(MediaType.APPLICATION_XML, MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("UP"))
                .andExpect(jsonPath("$.data.service").value("GS Vision API"));
    }

    @Test
    void missingResource_returns404JsonInsteadOf500() throws Exception {
        mockMvc.perform(get("/non-existent-endpoint")
                        .accept("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(containsString("Resource not found")))
                .andExpect(content().string(not(containsString("<ApiResponse"))));
    }

    @Test
    void unsupportedMethod_returns405JsonInsteadOf500() throws Exception {
        mockMvc.perform(post("/health"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(containsString("Method not allowed")));
    }

    @Test
    void adminEndpoint_stillRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/admin/dashboard/stats"))
                .andExpect(status().isForbidden());
    }

    @Test
    void corsPreflightForVercelFrontend_returnsAllowedHeaders() throws Exception {
        mockMvc.perform(options("/api/auth/login")
                        .header("Origin", "https://gs-vision.vercel.app")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "Authorization, Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "https://gs-vision.vercel.app"))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));
    }
}
