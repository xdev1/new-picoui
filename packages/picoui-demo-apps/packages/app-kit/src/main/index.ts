// The entry `app-kit`: an app in React, made from the description of its business (`domain-spec`).

import type { DataChanges } from './data/data-changes.js';
import { localSavedFilters } from './data/saved-filters.js';
import type { AppElementOptions } from './react/app/app-element.js';
import { appElement } from './react/app/app-element.js';
import type { AppRootProps } from './react/app/app-root.js';
import { AppRoot } from './react/app/app-root.js';
import type { AppRouterProps } from './react/app/app-router.js';
import { AppRouter } from './react/app/app-router.js';
import type { RecordLinkProps } from './react/app/navigation.js';
import { RecordLink, useNavigateTo } from './react/app/navigation.js';
import type { ListState, RecordState } from './react/data/queries.js';
import { useChanges, useData, useDataSource, useList, useRecord } from './react/data/queries.js';
import { defineApp, entityModule, listOf, page, related } from './react/dsl/app.js';
import { EntityForm } from './react/entity-form/entity-form.js';
import { FormTab, FormTabs } from './react/entity-form/form-tabs.js';
import type { FormFieldsProps } from './react/form/form-fields.js';
import { FormFields } from './react/form/form-fields.js';
import { useOpenForm } from './react/form/open-form.js';
import { useForm } from './react/form/use-form.js';
import type { EntityListProps } from './react/list/entity-list.js';
import { EntityList } from './react/list/entity-list.js';
import { EntityTable } from './react/list/entity-table.js';
import type { ListCardProps, RecordPart } from './react/list/list-card.js';
import { ListCard } from './react/list/list-card.js';
import type { GroupedRecords } from './react/list/use-ordered-list.js';
import { useOrderedList } from './react/list/use-ordered-list.js';
import type { EntityRecordProps } from './react/record/entity-record.js';
import { EntityRecord } from './react/record/entity-record.js';
import type { FlowOptions, RecordFlows } from './react/record/flows.js';
import { useRecordFlows } from './react/record/flows.js';
import { useKitTexts } from './react/texts/use-kit-texts.js';
import { iconImages } from './shared/icon-images.js';
import type { KitTexts } from './texts/texts.js';

export type * from './api/index.js';
export type * from './react/api/index.js';
export type {
  AppElementOptions,
  AppRootProps,
  AppRouterProps,
  DataChanges,
  EntityListProps,
  EntityRecordProps,
  FlowOptions,
  FormFieldsProps,
  GroupedRecords,
  KitTexts,
  ListCardProps,
  ListState,
  RecordFlows,
  RecordLinkProps,
  RecordPart,
  RecordState,
};
export {
  AppRoot,
  AppRouter,
  appElement,
  defineApp,
  EntityForm,
  EntityList,
  EntityRecord,
  EntityTable,
  entityModule,
  FormFields,
  FormTab,
  FormTabs,
  iconImages,
  ListCard,
  listOf,
  localSavedFilters,
  page,
  RecordLink,
  related,
  useChanges,
  useData,
  useDataSource,
  useForm,
  useKitTexts as useTexts,
  useList,
  useNavigateTo,
  useOpenForm,
  useOrderedList,
  useRecord,
  useRecordFlows,
};
