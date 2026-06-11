# mariadb_backend.py
from django.db.backends.mysql.base import DatabaseWrapper as MySQLDatabaseWrapper

class DatabaseWrapper(MySQLDatabaseWrapper):
    """Backend personnalisé pour MariaDB 10.4"""
    
    def fetch_returned_insert_id(self, cursor):
        """Contourne le problème de RETURNING pour MariaDB"""
        return cursor.lastrowid
    
    def execute_sql_with_returning(self, cursor, sql, params, returning_fields):
        """Exécute la requête sans RETURNING pour MariaDB"""
        cursor.execute(sql, params)
        return [cursor.lastrowid] if returning_fields else []