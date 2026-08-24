package dev.deliverylab;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

@Path("/api/version")
@Produces(MediaType.APPLICATION_JSON)
public class VersionResource {
    @ConfigProperty(name = "delivery.version", defaultValue = "dev") String version;
    @ConfigProperty(name = "delivery.sha", defaultValue = "local") String sha;
    @ConfigProperty(name = "delivery.environment", defaultValue = "local") String environment;

    @GET
    public VersionInfo version() {
        return new VersionInfo(version, sha, environment);
    }

    public record VersionInfo(String version, String sha, String environment) {}
}
