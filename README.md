\# DecentraCloud — Decentralized File Sharing Using Blockchain



\*\*Project Status: In Development\*\*



DecentraCloud is a blockchain-based cloud file-sharing application designed to combine encrypted file storage, controlled file sharing, and blockchain-based audit verification.



The project explores how blockchain technology, cryptographic encryption, and configurable storage systems can work together to improve the security, transparency, and integrity of cloud file-sharing operations.



\## 1. Key Features



\- \*\*AES-256-GCM Encryption:\*\* Encryption architecture for protecting stored files.

\- \*\*Envelope Encryption:\*\* Per-file data encryption keys with configurable key-management providers.

\- \*\*Access-Controlled Sharing:\*\* Permission-based file sharing and access revocation.

\- \*\*Blockchain Audit Trail:\*\* Solidity smart contract for recording file-event hashes.

\- \*\*Configurable Storage:\*\* Support for local storage, S3-compatible storage, and IPFS through storage-provider interfaces.

\- \*\*Authentication:\*\* JWT-based authentication.

\- \*\*Key Management:\*\* Provider architecture for local key management, AWS KMS, and HashiCorp Vault.

\- \*\*Malware Scanning:\*\* ClamAV integration.

\- \*\*Background Processing:\*\* Worker-based blockchain event processing.

\- \*\*Multisignature Governance:\*\* Safe integration architecture for sensitive administrative operations.



\## 2. Technology Stack



| Layer | Technologies |

|---|---|

| Frontend | Next.js 14, React, TypeScript |

| Backend | Node.js, Express.js |

| Database | PostgreSQL, Sequelize |

| Caching | Redis |

| Smart Contracts | Solidity, Hardhat |

| Encryption | AES-256-GCM |

| Storage | Local Storage, S3-compatible Storage, IPFS |

| Key Management | Local Provider, AWS KMS, HashiCorp Vault Adapters |

| Authentication | JWT |

| Malware Scanning | ClamAV |

| Infrastructure | Docker, Kubernetes, Nginx |



\## 3. System Architecture



DecentraCloud follows a modular full-stack architecture.



\### Frontend Layer

The Next.js and React frontend provides the user interface for file management, sharing, and application interactions.



\### Backend Layer

The Node.js and Express.js backend handles application requests, authentication, file operations, access permissions, and communication with supporting services.



\### Database Layer

PostgreSQL stores application records and file metadata, with Sequelize used for database interaction.



\### Encryption and Key Management Layer

AES-256-GCM is used for file encryption. The envelope-encryption architecture separates file data encryption from key-management operations.



\### Storage Layer

The storage abstraction supports configurable storage providers, including local storage, S3-compatible services, and IPFS.



\### Blockchain Layer

The Solidity-based FileEventRegistry smart contract is designed to record file-event hashes, providing a tamper-evident audit mechanism without storing file contents directly on-chain.



\### Background Processing Layer

Background workers process blockchain-related operations and asynchronous tasks.



\## 4. Security Architecture



The project incorporates the following security mechanisms:



\- JWT-based authentication.

\- AES-256-GCM file encryption.

\- Envelope-encryption architecture.

\- Configurable key-management providers.

\- Access permissions and file-sharing revocation.

\- Optional ClamAV malware scanning.

\- Blockchain-based file-event verification.



These are implemented or designed security mechanisms; independent security validation and production hardening remain necessary.



\## 5. Repository Structure



| Directory | Description |

|---|---|

| `frontend/` | Next.js frontend application |

| `src/` | Backend source code |

| `contracts/` | Solidity smart contracts |

| `contracts-test/` | Smart-contract tests |

| `test/` | Application tests |

| `db/` | Database configuration and migrations |

| `scripts/` | Setup and utility scripts |

| `docs/` | Project documentation |

| `docker/` | Docker configuration |

| `k8s/` | Kubernetes deployment manifests |

| `nginx/` | Nginx configuration |

| `ops/` | Operational resources |

| `backup/` | Backup-related resources |



\## 6. Environment Configuration



The project includes an `.env.example` file containing configuration variables for:



\- Application settings.

\- PostgreSQL database connection.

\- JWT authentication.

\- Encryption and key management.

\- Storage providers.

\- Redis.

\- ClamAV malware scanning.

\- Blockchain connectivity.

\- Safe multisignature governance.

\- Monitoring and tracing.



Create your local `.env` file using the provided setup instructions and configure the required services.



Never commit actual environment files, private keys, wallet credentials, passwords, or API tokens to the repository.



\## 7. Running the Project



The repository includes Docker configurations, setup scripts, database migration resources, smart-contract deployment scripts, and frontend/backend applications.



Before running the application:



1\. Install the required dependencies.

2\. Configure the environment variables.

3\. Set up PostgreSQL and the required supporting services.

4\. Review the backend and frontend setup instructions.

5\. Configure the required storage and blockchain providers.

6\. Run the available tests and build processes.



The current version has known installation and integration issues. A successful end-to-end installation and execution must be verified after the necessary fixes.



\## 8. Current Development Status



The project has a developed full-stack architecture and includes frontend, backend, database, encryption, storage, and blockchain components.



The following areas require further development and verification:



\- Dependency and package-lock corrections.

\- Database model and association fixes.

\- File upload and file-listing functionality.

\- Frontend production API configuration.

\- Kubernetes readiness-probe configuration.

\- Blockchain transaction retry and recovery mechanisms.

\- Backup encryption and restoration verification.

\- Authentication and application security hardening.

\- Integration and end-to-end testing.

\- Performance and load testing.



\## 9. Future Improvements



\- Complete end-to-end functionality.

\- Verify external storage and key-management integrations.

\- Improve authentication and session security.

\- Strengthen blockchain transaction reliability.

\- Complete automated testing.

\- Conduct independent smart-contract security auditing.

\- Improve deployment automation and monitoring.

\- Perform backup and disaster-recovery validation.



\## 10. Learning Outcomes



This project explores practical concepts in:



\- Full-stack software development.

\- REST API architecture.

\- Database management.

\- Cryptographic encryption.

\- Blockchain and smart-contract development.

\- Decentralized storage architecture.

\- Authentication and access control.

\- Containerization and deployment infrastructure.

\- Software testing and application security.



\---



\*\*Project Name:\*\* DecentraCloud  

\*\*Domain:\*\* Blockchain | Cloud Computing | Full-Stack Development | Application Security  

\*\*Status:\*\* In Development

