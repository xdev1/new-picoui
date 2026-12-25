import { useQuery } from '@tanstack/react-query';
import type { LinkProps } from '@tanstack/react-router';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { PageHeader } from 'picoui/react';

import { AnchorLink, StatusView, useFormat } from '../../../kit/index.js';
import type { Folder } from '../../domain/index.js';
import { formatSize } from '../../shared/lib/format.js';
import { appIcons, kindIcon } from '../../shared/ui/icons.js';
import type { Overview } from '../browser/index.js';
import { browserKeys, folderLink, kindLabels, useBrowserService } from '../browser/index.js';

export { OverviewPage };

// The start page: four cards (files, their size, storages, modified in the last week), the space by kind and by
// storage, and the last modified files.
function OverviewPage() {
  const service = useBrowserService();

  const { data: overview, isLoadingError, error, refetch } = useQuery({
    queryKey: browserKeys.overview(),
    queryFn: ({ signal }) => service.overview(signal),
  });

  const { data: folders = [] } = useQuery({
    queryKey: browserKeys.folders(),
    queryFn: ({ signal }) => service.folders(signal),
  });

  if (isLoadingError) {
    return <StatusView kind="error" message={error.message} actionLabel="Try again" onAction={() => void refetch()} />;
  }

  if (overview === undefined) {
    return <p className="file-center__muted">Loading …</p>;
  }

  if (overview.storages === 0) {
    return (
      <StatusView
        kind="empty"
        heading="No storages yet"
        message="An administrator sets them up, and says who may view or edit what is in them."
      />
    );
  }

  return (
    <div className="file-center__column">
      <PageHeader heading="Overview" subheading="The files in all storages at a glance." />
      <Numbers overview={overview} />
      <div className="file-center__grid-container">
        <div className="file-center__grid" data-columns="3">
          <ByKind overview={overview} />
          <ByStorage overview={overview} />
          <Recent overview={overview} folders={folders} />
        </div>
      </div>
    </div>
  );
}

type OverviewProps = {
  overview: Overview;
};

function Numbers({ overview }: OverviewProps) {
  const format = useFormat();

  return (
    <div className="file-center__grid-container">
      <div className="file-center__grid" data-columns="4">
        <StatCard
          label="Files"
          value={format.number(overview.files)}
          detail={`in ${overview.folders} folders`}
          to="/files"
          toLabel="Files"
        />
        <StatCard label="Space used" value={formatSize(format, overview.size)} detail="by all files" />
        <StatCard
          label="Storages"
          value={overview.storages}
          detail="where the files are kept"
          to="/files"
          toLabel="Files"
        />
        <StatCard label="Modified this week" value={overview.thisWeek} detail="in the last 7 days" />
      </div>
    </div>
  );
}

type StatCardProps = {
  label: string;
  value: ReactNode;
  detail: string;
  to?: LinkProps['to'];
  toLabel?: string;
};

// A number of the start page, a link to the page it is about (its name at the top right) where there is one.
function StatCard({ label, value, detail, to, toLabel }: StatCardProps) {
  const content = (
    <>
      <span className="file-center__row" data-between="">
        <span className="file-center__caption">{label}</span>
        {to !== undefined && toLabel !== undefined && (
          <span className="file-center__card-target">
            {toLabel}
            {appIcons.target}
          </span>
        )}
      </span>
      <span className="file-center__card-value">{value}</span>
      <span className="file-center__muted">{detail}</span>
    </>
  );

  return to === undefined
    ? <div className="file-center__card">{content}</div>
    : <Link to={to} className="file-center__card" data-link="">{content}</Link>;
}

type PanelProps = {
  title: string;
  children: ReactNode;
};

// A panel of the start page: a card with a heading.
function Panel({ title, children }: PanelProps) {
  return (
    <section className="file-center__card">
      <h3 className="file-center__panel-title">{title}</h3>
      {children}
    </section>
  );
}

type ShareProps = {
  /** What the bar is about (its icon and name). */
  name: ReactNode;
  figures: string;
  /** The bar's share, 0 to 1. */
  share: number;
};

// A line of a panel with its bar: the name, its figures, and the share as a bar.
function Share({ name, figures, share }: ShareProps) {
  return (
    <div>
      <div className="file-center__row" data-between="">
        {name}
        <span className="file-center__muted file-center__figures">{figures}</span>
      </div>
      <progress className="file-center__bar" value={share} max={1} aria-hidden />
    </div>
  );
}

// The space of each kind of file, as bars (the largest first), with the number of files.
function ByKind({ overview }: OverviewProps) {
  const format = useFormat();
  const max = Math.max(1, ...overview.byKind.map((entry) => entry.size));

  return (
    <Panel title="Space by kind">
      <div className="file-center__column" data-gap="xs">
        {overview.byKind.map((entry) => (
          <Share
            key={entry.kind}
            name={
              <span className="file-center__entry" data-kind={entry.kind}>
                <span className="file-center__kind">{kindIcon(entry.kind)}</span>
                {kindLabels[entry.kind]}
              </span>
            }
            figures={`${formatSize(format, entry.size)} · ${entry.files}`}
            share={entry.size / max}
          />
        ))}
      </div>
    </Panel>
  );
}

// The space of each storage (a link that opens it), as a share of all files.
function ByStorage({ overview }: OverviewProps) {
  const format = useFormat();

  return (
    <Panel title="Storages">
      <div className="file-center__column" data-gap="sm">
        {overview.byStorage.map((entry) => (
          <Share
            key={entry.storage.id}
            name={
              <span className="file-center__entry">
                <span className="file-center__kind">{appIcons.storage}</span>
                <AnchorLink {...folderLink(entry.storage.id)} className="file-center__truncate">
                  {entry.storage.name}
                </AnchorLink>
              </span>
            }
            figures={`${formatSize(format, entry.size)} · ${entry.files} files`}
            share={overview.size === 0 ? 0 : entry.size / overview.size}
          />
        ))}
      </div>
    </Panel>
  );
}

type RecentProps = {
  overview: Overview;
  folders: readonly Folder[];
};

// The last modified files: each with its folder (a link that opens it) and when.
function Recent({ overview, folders }: RecentProps) {
  const format = useFormat();

  return (
    <Panel title="Recently modified">
      <div className="file-center__column" data-gap="xs">
        {overview.recent.map((file) => (
          <div key={file.id} className="file-center__row" data-between="">
            <span className="file-center__entry" data-kind={file.kind}>
              <span className="file-center__kind">{kindIcon(file.kind)}</span>
              <span className="file-center__column" data-gap="none">
                <span className="file-center__truncate">{file.name}</span>
                <AnchorLink {...folderLink(file.folderId)} className="file-center__truncate file-center__small">
                  {folders.find((folder) => folder.id === file.folderId)?.name ?? ''}
                </AnchorLink>
              </span>
            </span>
            <span className="file-center__muted file-center__small file-center__figures">
              {format.dateTime(file.modified)}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
