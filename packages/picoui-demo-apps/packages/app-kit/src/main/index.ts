// The entry of the app-kit package.

import type { AppElementOptions } from './app/app-element.js';
import { appElement } from './app/app-element.js';
import type { AppRootProps } from './app/app-root.js';
import { AppRoot } from './app/app-root.js';
import type { AppRouterProps } from './app/app-router.js';
import { AppRouter } from './app/app-router.js';
import type { RecordLinkProps } from './app/navigation.js';
import { RecordLink, useNavigateTo } from './app/navigation.js';
import { DataError } from './data/data-error.js';
import { computedValues, entityFilters, handle, inMemoryProvider, seed } from './data/in-memory.js';
import type { DataChanges, ListState, RecordState } from './data/queries.js';
import { useChanges, useData, useList, useRecord } from './data/queries.js';
import { defineApp, entityModule, listOf, page } from './dsl/app.js';
import { action, entity, link } from './dsl/entity.js';
import {
  belongsTo,
  boolean,
  choice,
  computed,
  count,
  date,
  dateTime,
  email,
  fields,
  files,
  group,
  list,
  longText,
  number,
  password,
  text,
  time,
  url,
} from './dsl/fields.js';
import type { FormFieldsProps } from './form/form-fields.js';
import { FormFields } from './form/form-fields.js';
import { useOpenForm } from './form/open-form.js';
import { useForm } from './form/use-form.js';
import type { EntityListProps } from './list/entity-list.js';
import { EntityList } from './list/entity-list.js';
import type { RecordFlows } from './record/flows.js';
import { useRecordFlows } from './record/flows.js';
import type { KitTexts } from './texts/texts.js';
import { useKitTexts } from './texts/texts.js';

export type * from './api/index.js';
export type {
  AppElementOptions,
  AppRootProps,
  AppRouterProps,
  DataChanges,
  EntityListProps,
  FormFieldsProps,
  KitTexts,
  ListState,
  RecordFlows,
  RecordLinkProps,
  RecordState,
};
export {
  AppRoot,
  AppRouter,
  action,
  appElement,
  belongsTo,
  boolean,
  choice,
  computed,
  computedValues,
  count,
  DataError,
  date,
  dateTime,
  defineApp,
  EntityList,
  email,
  entity,
  entityFilters,
  entityModule,
  FormFields,
  fields,
  files,
  group,
  handle,
  inMemoryProvider,
  link,
  list,
  listOf,
  longText,
  number,
  page,
  password,
  RecordLink,
  seed,
  text,
  time,
  url,
  useChanges,
  useData,
  useForm,
  useKitTexts as useTexts,
  useList,
  useNavigateTo,
  useOpenForm,
  useRecord,
  useRecordFlows,
};
