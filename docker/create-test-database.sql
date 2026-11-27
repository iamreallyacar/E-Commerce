-- Integration and system tests each get their own database, so they never touch development data
-- or each other's.
CREATE DATABASE hcs_test OWNER hcs;
CREATE DATABASE hcs_system OWNER hcs;
