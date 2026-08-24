package dev.deliverylab;

import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.CoreMatchers.equalTo;

@QuarkusTest
class ReadinessResourceTest {
    private static final String DIGEST = "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

    @Test
    void acceptsAReproducibleCandidate() {
        given().contentType("application/json")
                .body("""
                        {"version":"v1.2.3","sha":"a84f2c1","testsPassed":true,"digest":"%s"}
                        """.formatted(DIGEST))
                .when().post("/api/readiness")
                .then().statusCode(200).body("ready", equalTo(true)).body("sha", equalTo("a84f2c1"));
    }

    @Test
    void rejectsACandidateWithoutPassingTests() {
        given().contentType("application/json")
                .body("""
                        {"version":"1.2.3","sha":"a84f2c1","testsPassed":false,"digest":"%s"}
                        """.formatted(DIGEST))
                .when().post("/api/readiness")
                .then().statusCode(400);
    }

    @Test
    void exposesHealthAndVersion() {
        given().when().get("/q/health").then().statusCode(200);
        given().when().get("/api/version").then().statusCode(200).body("environment", equalTo("local"));
    }
}
