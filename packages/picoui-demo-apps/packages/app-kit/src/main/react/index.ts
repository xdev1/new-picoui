// The entry `app-kit/react`: the views of an app on `app-kit`, in React.

import type { DataChanges } from '../data/data-changes.js';
import { iconImages } from '../shared/icon-images.js';
import type { KitTexts } from '../texts/texts.js';
import type { AppElementOptions } from './app/app-element.js';
import { appElement } from './app/app-element.js';
import type { AppRootProps } from './app/app-root.js';
import { AppRoot } from './app/app-root.js';
import type { AppRouterProps } from './app/app-router.js';
import { AppRouter } from './app/app-router.js';
import type { RecordLinkProps } from './app/navigation.js';
import { RecordLink, useNavigateTo } from './app/navigation.js';
import type { ListState, RecordState } from './data/queries.js';
import { useChanges, useData, useDataSource, useList, useRecord } from './data/queries.js';
import { defineApp, entityModule, listOf, page, related } from './dsl/app.js';
import type { FormFieldsProps } from './form/form-fields.js';
import { FormFields } from './form/form-fields.js';
import { useOpenForm } from './form/open-form.js';
import { useForm } from './form/use-form.js';
import type { EntityListProps } from './list/entity-list.js';
import { EntityList } from './list/entity-list.js';
import type { GroupedRecords } from './list/use-ordered-list.js';
import { useOrderedList } from './list/use-ordered-list.js';
import type { EntityRecordProps } from './record/entity-record.js';
import { EntityRecord } from './record/entity-record.js';
import type { FlowOptions, RecordFlows } from './record/flows.js';
import { useRecordFlows } from './record/flows.js';
import { useKitTexts } from './texts/use-kit-texts.js';

export type * from './api/index.js';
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
  ListState,
  RecordFlows,
  RecordLinkProps,
  RecordState,
};
export {
  AppRoot,
  AppRouter,
  appElement,
  defineApp,
  EntityList,
  EntityRecord,
  entityModule,
  FormFields,
  iconImages,
  listOf,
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
