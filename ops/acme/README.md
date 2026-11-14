# TLS automation

Kubernetes: use cert-manager with a ClusterIssuer and ACME account key stored as a Kubernetes secret. Prefer DNS-01 for private/internal services; HTTP-01 for public HTTP ingress.

Renewal is automated by cert-manager. Monitor certificate expiration and renewal failures.
