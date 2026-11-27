-- Integration tests get their own database, so they never touch development data.
CREATE DATABASE hcs_test OWNER hcs;
