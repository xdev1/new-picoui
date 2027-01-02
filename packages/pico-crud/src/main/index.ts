export type {
  AnyResource,
  FieldConfig,
  FieldKind,
  FieldSpec,
  FormFields,
  RecordId,
  Resource,
  ResourceAction,
  ResourceConfig,
  ResourceData,
  ResourceRecord,
  Rights,
} from './api.js';
export { resource } from './core/resource.js';
export { ValidationError } from './core/validation-error.js';
export { useResourceForm } from './react/form.js';
export { crudRoutes } from './react/routes.js';
export type { ResourceTableProps } from './react/table.js';
export { ResourceTable } from './react/table.js';
