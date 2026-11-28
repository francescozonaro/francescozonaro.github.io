import { HiChevronDown, HiChevronUp } from "react-icons/hi2";

export function CollapsibleCard({
  icon: Icon,
  title,
  badge,
  actions,
  isCollapsed,
  onToggleCollapse,
  children,
  customClasses = "",
}) {
  return (
    <div
      className={`border-[0.5px] border-background-dark rounded-xl overflow-hidden bg-background-dark/20 shadow-md transition-all ${customClasses}`}
    >
      <div
        className={`px-4 py-2.5 bg-background-dark/60 flex justify-between items-center border-b transition-colors duration-300 ${
          !isCollapsed ? "border-background-dark/50" : "border-transparent"
        }`}
      >
        <div className="flex items-center space-x-2">
          {Icon && <Icon className="h-4 w-4 text-secondary flex-shrink-0" />}
          <span className="font-bold text-sm tracking-wide">{title}</span>
          {badge}
        </div>

        <div className="flex items-center space-x-2">
          {actions}
          <button
            onClick={onToggleCollapse}
            className="p-1 rounded text-primary/60 hover:text-primary hover:bg-background-darker transition-colors border border-background-dark/60 bg-background-dark/50 cursor-pointer"
            title={isCollapsed ? "Expand" : "Collapse"}
          >
            {isCollapsed ? (
              <HiChevronDown className="h-4 w-4" />
            ) : (
              <HiChevronUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div
        className={`grid min-h-0 transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          isCollapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
        }`}
        aria-hidden={isCollapsed}
        inert={isCollapsed ? "" : undefined}
      >
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}
