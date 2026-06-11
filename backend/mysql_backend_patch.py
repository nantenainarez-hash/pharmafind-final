# mysql_backend_patch.py
"""
Patch pour rendre Django 6.0 compatible avec MariaDB 10.4
Désactive la fonction RETURNING qui n'existe pas dans MariaDB 10.4
"""

from django.db.backends.mysql.base import DatabaseWrapper as BaseDatabaseWrapper
from django.db.backends.mysql.features import DatabaseFeatures as BaseFeatures

class PatchedFeatures(BaseFeatures):
    """Désactive RETURNING pour MariaDB 10.4"""
    
    @property
    def can_return_columns_from_insert(self):
        return False
    
    @property
    def can_return_rows_from_bulk_insert(self):
        return False


class DatabaseWrapper(BaseDatabaseWrapper):
    """Wrapper MySQL patché pour MariaDB 10.4"""
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.features = PatchedFeatures(self)
    
    def _get_connection_params(self):
        params = super()._get_connection_params()
        # Désactiver la vérification de version
        params['sql_mode'] = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION'
        return params


# Patch global pour désactiver les fonctionnalités RETURNING
def patch_mariadb_compatibility():
    """Applique le patch pour la compatibilité MariaDB 10.4"""
    from django.db.backends.mysql import features, base
    
    # Désactiver RETURNING
    features.DatabaseFeatures.can_return_columns_from_insert = False
    features.DatabaseFeatures.can_return_rows_from_bulk_insert = False
    base.DatabaseWrapper = DatabaseWrapper