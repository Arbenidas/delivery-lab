package dev.deliverylab;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

@Path("/api/readiness")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class ReadinessResource {
    @POST
    public ReadinessResult validate(@Valid Candidate candidate) {
        return new ReadinessResult(true, candidate.version(), candidate.sha(), candidate.digest());
    }

    public record Candidate(
            @NotBlank @Pattern(regexp = "^v?\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?$") String version,
            @NotBlank @Pattern(regexp = "^[0-9a-f]{7,40}$") String sha,
            @AssertTrue boolean testsPassed,
            @NotBlank @Pattern(regexp = "^sha256:[0-9a-f]{64}$") String digest) {}

    public record ReadinessResult(boolean ready, String version, String sha, String digest) {}
}
