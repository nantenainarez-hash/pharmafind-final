-- Exécuter ce script dans MySQL Workbench AVANT de lancer migrate
-- 1. Cliquez sur l'icône SQL (Ctrl+T)
-- 2. Copiez ce contenu et cliquez sur l'éclair ⚡

DROP DATABASE IF EXISTS pharmafind;
CREATE DATABASE pharmafind
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Vérification
SHOW DATABASES LIKE 'pharmafind';
