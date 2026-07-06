


##### Up & Running

###### Development mode with docker
```
$ docker compose up -d
$ docker compose logs -f backend_svc
```

###### Production mode with docker
```
$ docker compose -f ./docker-compose.prod.yaml up -d --build 
$ docker compose logs -f backend_svc
```






## RBAC ERP 

RBAC = Role Based Access Control
ERP = Enterprise Resource Planning


- Bulk Operation

- Dynamic Role & Permission
- Role Based Modules


# Features
- Enterprise-grade document management with full audit history and safe soft-delete restoration.





## Deployment Setup
Minimal, CORRECT mental model

- Process		: separate containers
- Runtime		: different NODE_ENV
- Code			: different startup command
- Docker		: different compose files
- Ports			: different exposed ports
- Volumes		: NO bind mount in prod


###### DEV

- runs TS
- hot reload
- bind mount
- ts-node / nodemon
- mutable


###### PROD

- runs JS only
- no bind mount
- immutable image
- node dist/…
- restartable
