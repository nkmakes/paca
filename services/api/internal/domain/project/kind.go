package projectdom

// ProjectKind is persisted in project settings to avoid changing the project
// record and its existing callers. Missing settings denote a standard project.
type ProjectKind string

const (
	ProjectKindStandard    ProjectKind = "standard"
	ProjectKindInitiatives ProjectKind = "initiatives"
	projectKindKey                     = "project_kind"
)

func (p *Project) Kind() ProjectKind {
	if p.Settings[projectKindKey] == string(ProjectKindInitiatives) {
		return ProjectKindInitiatives
	}
	return ProjectKindStandard
}

// SetKind keeps the setting canonical. Kind is set at project creation
// and is not mutable through a generic settings update.
func (p *Project) SetKind(kind ProjectKind) {
	if kind == ProjectKindInitiatives {
		if p.Settings == nil {
			p.Settings = make(map[string]any)
		}
		p.Settings[projectKindKey] = string(kind)
	} else {
		delete(p.Settings, projectKindKey)
	}
}
