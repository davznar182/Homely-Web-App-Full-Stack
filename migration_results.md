Resultados de la importación (staging)

Conteos verificados durante la validación final:
- users: 19
- tasks: 12
- rewards: 16
- reward_redemptions: 0
- notifications: 36
- activities: 0
- task_templates: 0
- badges: 0
- user_badges: 0
- home_config: 2

Notas:
- Los conteos reflejan el estado después de ejecutar `scripts/migrate/all-migrate.js` contra el proyecto de staging.
- Algunos conjuntos (activities, reward_redemptions) quedaron vacíos por diseño o porque las entidades no existían en el estado local guardado.

Si detectas discrepancias, dímelas y generaré consultas de reconciliación y un patch incremental para migrar filas faltantes.
