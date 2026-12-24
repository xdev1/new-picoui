import type { Project } from '../domain/time.js';

export { ProjectName };

type ProjectNameProps = {
  project: Project;
  /** Whether its client is behind the name. */
  withClient?: boolean;
};

// A project with its color before its name.
function ProjectName({ project, withClient = false }: ProjectNameProps) {
  return (
    <span className="time-tracker__project">
      <span className="time-tracker__dot" style={{ backgroundColor: project.color }} aria-hidden />
      <span className="time-tracker__ellipsis">
        {project.name}
        {withClient && project.client !== undefined && (
          <span className="time-tracker__muted">{` · ${project.client}`}</span>
        )}
      </span>
    </span>
  );
}
