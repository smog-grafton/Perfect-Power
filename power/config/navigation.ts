import {
  FileSpreadsheet,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  Users,
} from 'lucide-react';
import type { ComponentType } from 'react';

export type PowerNavItem = {
  label: string;
  href?: string;
  icon?: ComponentType<{ className?: string }>;
  children?: PowerNavItem[];
  permissions?: string[];
  roles?: string[];
};

export const powerNavigation: PowerNavItem[] = [
  {
    label: 'Dashboard',
    href: '/power/dashboard',
    icon: LayoutDashboard,
    permissions: ['view_dashboard'],
  },
  {
    label: 'Sales',
    icon: FileText,
    children: [
      {
        label: 'Quotations',
        href: '/power/quotations',
        permissions: ['manage_quotations', 'quotations.manage'],
      },
      {
        label: 'Invoices',
        href: '/power/invoices',
        permissions: ['manage_invoices', 'invoices.manage'],
      },
      {
        label: 'Payments',
        href: '/power/payments',
        permissions: ['record_payments', 'payments.manage'],
      },
      {
        label: 'Receipts',
        href: '/power/receipts',
        permissions: ['receipts.view'],
      },
    ],
  },
  {
    label: 'Operations',
    icon: FolderKanban,
    children: [
      {
        label: 'Customers',
        href: '/power/customers',
        permissions: ['manage_customers', 'customers.manage'],
      },
      {
        label: 'Projects',
        href: '/power/projects',
        permissions: ['manage_projects', 'projects.manage'],
      },
      {
        label: 'Products',
        href: '/power/products',
        permissions: ['manage_products', 'products.manage'],
      },
      {
        label: 'Inventory',
        href: '/power/products',
        permissions: ['manage_inventory', 'inventory.manage'],
      },
    ],
  },
  {
    label: 'Administration',
    icon: Users,
    children: [
      {
        label: 'Users',
        href: '/power/users',
        permissions: ['users.view', 'users.manage'],
      },
      {
        label: 'Settings',
        href: '/power/settings',
        permissions: ['manage_settings', 'company.manage'],
      },
    ],
  },
];

export const quickActions = [
  { label: 'New Quotation', href: '/power/quotations/new', icon: FileText },
  { label: 'New Invoice', href: '/power/invoices/new', icon: FileSpreadsheet },
  { label: 'Add Product', href: '/power/products', icon: Package },
  { label: 'Settings', href: '/power/settings', icon: Settings },
  { label: 'Receipts', href: '/power/receipts', icon: Receipt },
];
