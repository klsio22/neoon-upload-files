import React from "react"

interface BreadcrumbItem {
  name: string
  prefix: string
}

interface BreadcrumbNavProps {
  breadcrumbs: BreadcrumbItem[]
  onNavigate: (prefix: string) => void
}

export function BreadcrumbNav({ breadcrumbs, onNavigate }: Readonly<BreadcrumbNavProps>) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {breadcrumbs.map((crumb, i) => (
        <React.Fragment key={crumb.prefix}>
          {i > 0 && <span className="text-gray-400">/</span>}
          <button
            onClick={() => onNavigate(crumb.prefix)}
            className="text-blue-600 hover:text-blue-700 hover:underline"
          >
            {crumb.name}
          </button>
        </React.Fragment>
      ))}
    </div>
  )
}
