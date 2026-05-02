# Plan: Flatten Settings Navigation in Sidebar

Remove the collapsible Settings dropdown from the sidebar and make Settings a flat nav item alongside Dashboard through Reports.

## Changes to `components/app-shell.tsx`

### 1. Remove unused imports

Remove from lucide-react imports:
- `ChevronDown`
- `DatabaseZap`
- `LockKeyhole`
- `MessageSquareText`
- `ShieldCheck`
- `SlidersHorizontal`
- `FolderKanban`

Also remove the `useEffect` import (no longer needed).

### 2. Add Settings to `navItems` array

Add this entry at the end of the array (after Reports):

```ts
{
  href: "/settings",
  label: "Settings",
  description: "System configuration",
  icon: Settings2,
  roles: ["super_admin", "admin"],
},
```

### 3. Delete the entire `settingsNavItems` array

Remove the full `settingsNavItems` const (~50 lines) containing Software Settings, Access Control, Role Permission, SMS, Notifications, and Data Synchronizer entries.

### 4. Simplify `NavContent` component

Remove from the function body:
- `allowedSettingsItems` variable
- `isSettingsRoute` variable
- `isSettingsOpen` / `setIsSettingsOpen` state
- `useEffect` that auto-expands settings on settings routes

### 5. Remove collapsible Settings section from JSX

Delete the entire block:
```tsx
{allowedSettingsItems.length > 0 ? (
  <>
    <div className="mb-3 mt-6 px-2">...</div>
    <div className="flex flex-col gap-2">
      <button ... Settings toggle ...>
      {isSettingsOpen ? ( <div ... settings sub-items ... /> ) : null}
    </div>
  </>
) : null}
```

The "System" section label and all nested settings links are removed with this block.

### 6. No changes needed

- `TopBar`, `UserDropdown`, and `AppShell` components remain unchanged.
- The `/settings` route and all sub-routes (`/settings/software`, `/settings/access-control`, etc.) remain — only the sidebar navigation structure changes.

## Result

Settings appears as a single flat item in the "Main Menu" list, navigating to `/settings` (which redirects to `/settings/access-control`). The sidebar no longer has a "System" section or collapsible dropdown.
