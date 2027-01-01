\set ON_ERROR_STOP on
\getenv owner OWNER_PASSWORD
\getenv web WEB_PASSWORD
\getenv worker WORKER_PASSWORD
\getenv kc KC_PASSWORD
CREATE ROLE lf_owner LOGIN PASSWORD :'owner';
CREATE ROLE lf_web LOGIN PASSWORD :'web';
CREATE ROLE lf_worker LOGIN PASSWORD :'worker';
CREATE ROLE lf_keycloak LOGIN PASSWORD :'kc';
CREATE DATABASE ledgerflow OWNER lf_owner;
CREATE DATABASE ledgerflow_shadow OWNER lf_owner;
CREATE DATABASE keycloak OWNER lf_keycloak;
REVOKE ALL ON DATABASE ledgerflow, ledgerflow_shadow, keycloak FROM PUBLIC;
GRANT CONNECT ON DATABASE ledgerflow TO lf_web, lf_worker;
