"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { 
  Plus, 
  Search, 
  Tag, 
  Tags, 
  PackagePlus, 
  Sparkles, 
  AlertTriangle, 
  MoreVertical,
  Pencil,
  Trash2,
  ChevronRight,
  Filter,
  Layers,
  Box,
  LayoutGrid
} from "lucide-react";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";

import { ExportMenuButton } from "@/components/export-menu-button";
import { 
  EmptySurface, 
  MetricCard, 
  MetricGrid, 
  PageIntro 
} from "@/components/page-system";
import { 
  fetchCategories, 
  createCategory, 
  updateCategory, 
  deleteCategory, 
  type CategoryRecord 
} from "@/lib/client/ticketing-api";
import { 
  ActionIconButtons, 
  DeleteRecordDialog, 
  RecordDialog, 
  type RecordField 
} from "@/components/record-actions";
import { useTenant } from "@/hooks/use-tenant";

export function CategoriesPage() {
  const router = useRouter();
  const { activeTenant } = useTenant();
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [countFilter, setCountFilter] = useState<"all" | "has-products" | "empty">("all");

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryRecord | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    parentId: "none",
    isActive: true,
  });

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryRecord | null>(null);

  useEffect(() => {
    loadCategories();
  }, [activeTenant?.id]);

  async function loadCategories() {
    try {
      setLoading(true);
      const data = await fetchCategories();
      setCategories(data);
    } catch (error) {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  const filteredCategories = useMemo(() => {
    return categories.filter((cat) => {
      const matchesSearch = 
        cat.name.toLowerCase().includes(search.toLowerCase()) || 
        cat.code.toLowerCase().includes(search.toLowerCase());
      
      const matchesStatus = 
        statusFilter === "all" || 
        (statusFilter === "active" && cat.isActive) || 
        (statusFilter === "inactive" && !cat.isActive);

      const matchesCount = 
        countFilter === "all" || 
        (countFilter === "has-products" && cat.productCount > 0) || 
        (countFilter === "empty" && cat.productCount === 0);

      return matchesSearch && matchesStatus && matchesCount;
    });
  }, [categories, search, statusFilter, countFilter]);

  const openAddModal = () => {
    setEditingCategory(null);
    setFormData({
      name: "",
      code: "",
      description: "",
      parentId: "none",
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (category: CategoryRecord) => {
    setEditingCategory(category);
    setFormData({
      name: category.name || "",
      code: category.code || "",
      description: category.description || "",
      parentId: category.parentId || "none",
      isActive: !!category.isActive,
    });
    setModalOpen(true);
  };

  const handleNameChange = (name: string) => {
    const code = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").toUpperCase();
    setFormData((prev) => ({ ...prev, name, code: prev.code === "" || prev.code === prev.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").toUpperCase() ? code : prev.code }));
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("Category name is required");
      return;
    }

    try {
      const payload = {
        ...formData,
        tenantId: activeTenant?.id || "",
        parentId: formData.parentId === "none" ? null : formData.parentId,
      };

      if (editingCategory) {
        await updateCategory({ id: editingCategory.id, ...payload });
        toast.success("Category updated successfully");
      } else {
        await createCategory(payload);
        toast.success("Category created successfully");
      }
      
      setModalOpen(false);
      loadCategories();
    } catch (error: any) {
      toast.error(error.message || "Failed to save category");
    }
  };

  const handleDelete = async () => {
    if (!categoryToDelete) return;
    try {
      await deleteCategory(categoryToDelete.id);
      toast.success("Category deleted");
      setDeleteConfirmOpen(false);
      loadCategories();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete category");
    }
  };

  const exportColumns = [
    { key: "name", label: "Category" },
    { key: "code", label: "Code" },
    { key: "description", label: "Description" },
    { key: "productCount", label: "SKU Count" },
    { key: "isActive", label: "Status" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        eyebrow={<><Layers className="h-3.5 w-3.5" /> Service Architecture</>}
        title="Service Categories"
        description="Organize your tickets, tour programs, and retail services into logical groups to improve operational tracking and reporting efficiency."
        actions={
          <>
            <ExportMenuButton
              fileName="categories"
              title="Categories"
              columns={exportColumns}
              rows={filteredCategories.map(cat => ({
                ...cat,
                isActive: cat.isActive ? "Active" : "Inactive"
              }))}
            />
            <Button onClick={openAddModal} className="bg-[#3b82f6] hover:bg-[#2563eb] text-white">
              <Plus className="h-4 w-4" />
              Add Service Line
            </Button>
          </>
        }
      />

      <MetricGrid>
        <MetricCard
          label="Service Lines"
          value={categories.length}
          icon={<Tags className="h-6 w-6" strokeWidth={2.5} />}
          tone="blue"
          footer="Active operational groups"
        />
        <MetricCard
          label="Mapped Items"
          value={categories.reduce((acc, c) => acc + c.productCount, 0)}
          icon={<PackagePlus className="h-6 w-6" strokeWidth={2.5} />}
          tone="green"
          footer="Tickets & products assigned"
        />
        <MetricCard
          label="Operational Volume"
          value={categories.reduce((acc, c) => acc + c.totalStockVolume, 0).toLocaleString()}
          icon={<Box className="h-6 w-6" strokeWidth={2.5} />}
          tone="purple"
          footer="Total capacity across lines"
        />
        <MetricCard
          label="Review Required"
          value={categories.filter(c => c.productCount === 0).length}
          icon={<AlertTriangle className="h-6 w-6" strokeWidth={2.5} />}
          tone={categories.filter(c => c.productCount === 0).length > 0 ? "amber" : "slate"}
          footer="Lines with no active items"
        />
      </MetricGrid>

      <div className="flex flex-col gap-4 md:flex-row md:items-center justify-between">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or code..."
            className="pl-10 h-11 rounded-xl bg-white border-border"
          />
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-border">
            <Filter className="h-4 w-4 ml-2 text-muted-foreground" />
            <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
              <SelectTrigger className="h-9 w-[120px] border-none bg-transparent focus:ring-0">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <div className="h-4 w-px bg-border mx-1" />
            <Select value={countFilter} onValueChange={(v: any) => setCountFilter(v)}>
              <SelectTrigger className="h-9 w-[140px] border-none bg-transparent focus:ring-0">
                <SelectValue placeholder="Stock" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Inventory</SelectItem>
                <SelectItem value="has-products">Has Products</SelectItem>
                <SelectItem value="empty">Empty</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1,2,3,4,5].map(i => <div key={i} className="h-20 rounded-xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : filteredCategories.length > 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-slate-50 bg-slate-50/50">
                  <th className="px-6 py-4 text-left text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">SERVICE LINE</th>
                  <th className="px-6 py-4 text-left text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">CODE</th>
                  <th className="px-6 py-4 text-left text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">ITEM COUNT</th>
                  <th className="px-6 py-4 text-left text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">STATUS</th>
                  <th className="px-6 py-4 text-left text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">OPERATIONAL VOL</th>
                  <th className="px-6 py-4 text-right text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredCategories.map((category) => (
                  <CategoryRow 
                    key={category.id} 
                    category={category} 
                    onView={() => router.push(`/products?category=${encodeURIComponent(category.name)}`)}
                    onEdit={() => openEditModal(category)}
                    onDelete={() => {
                      setCategoryToDelete(category);
                      setDeleteConfirmOpen(true);
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptySurface 
          title="No service lines found"
          description="Try adjusting your filters or search query to find the correct operational grouping."
          icon={<LayoutGrid className="h-10 w-10 text-slate-300" />}
        />
      )}

      {/* Add / Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden rounded-[32px] border-none shadow-2xl">
          <DialogHeader className="p-8 pb-0">
            <DialogTitle className="text-2xl font-bold text-slate-900">
              {editingCategory ? "Update Service Line" : "Create New Service Line"}
            </DialogTitle>
            <DialogDescription className="text-slate-500 font-medium mt-1">
              {editingCategory 
                ? "Modify service line details and hierarchical placement." 
                : "Define a new service line to organize your tickets and products."}
            </DialogDescription>
          </DialogHeader>
          
          <div className="p-8 flex flex-col gap-6">
            <div className="grid gap-2">
              <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-slate-400">Service Line Name</Label>
              <Input 
                id="name"
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. VIP Ferry Service"
                className="h-12 border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="code" className="text-xs font-bold uppercase tracking-wider text-slate-400">Category Code</Label>
                <Input 
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  placeholder="CODE"
                  className="h-12 border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="parentId" className="text-xs font-bold uppercase tracking-wider text-slate-400">Parent Category</Label>
                <Select value={formData.parentId} onValueChange={(v) => setFormData(prev => ({ ...prev, parentId: v }))}>
                  <SelectTrigger className="h-12 border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (Top Level)</SelectItem>
                    {categories.filter(c => c.id !== editingCategory?.id).map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description" className="text-xs font-bold uppercase tracking-wider text-slate-400">Description (Optional)</Label>
              <Textarea 
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Briefly describe what goes into this category..."
                className="min-h-[100px] border-slate-200 rounded-xl resize-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all"
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-bold text-slate-800">Category Status</span>
                <span className="text-[11px] font-medium text-slate-500 italic">Toggle visibility across the system</span>
              </div>
              <Switch 
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
              />
            </div>
          </div>

          <DialogFooter className="p-8 pt-0 flex gap-3">
            <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1 h-12 rounded-xl font-bold text-slate-600 border-slate-200 hover:bg-slate-50">
              Cancel
            </Button>
            <Button onClick={handleSave} className="flex-1 h-12 rounded-xl font-bold bg-[#3b82f6] text-white hover:bg-[#2563eb] border-none shadow-lg shadow-blue-500/20">
              Save Service Line
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteRecordDialog 
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete Category"
        description={`Are you sure you want to delete "${categoryToDelete?.name}"? This action cannot be undone and may affect products currently assigned to this category.`}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function CategoryRow({ 
  category, 
  onEdit, 
  onDelete,
  onView
}: { 
  category: CategoryRecord; 
  onEdit: () => void; 
  onDelete: () => void;
  onView: () => void;
}) {
  return (
    <tr className="group hover:bg-slate-50/50 transition-colors">
      <td className="px-6 py-6">
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
            <Tags className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900">{category.name}</div>
            <div className="text-[11px] font-medium text-slate-400 truncate max-w-[200px] mt-0.5">{category.description || "No description provided"}</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-[10px] font-black text-blue-600 uppercase tracking-widest">
           <Layers className="h-3 w-3" />
           {category.code}
        </div>
      </td>
      <td className="px-6 py-6">
        <div className="flex flex-col">
          <span className="text-sm font-black text-slate-700">{category.productCount}</span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Listed Items</span>
        </div>
      </td>
      <td className="px-6 py-6">
        {category.isActive ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-[10px] font-black text-emerald-600 uppercase tracking-widest">
            AVAILABLE
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-black text-slate-500 uppercase tracking-widest">
            DISABLED
          </div>
        )}
      </td>
      <td className="px-6 py-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-100 text-[10px] font-black text-amber-600 uppercase tracking-widest">
           {category.totalStockVolume.toLocaleString()} Units
        </div>
      </td>
      <td className="px-6 py-6 text-right">
        <ActionIconButtons 
          label={category.name}
          onView={onView}
          onEdit={onEdit}
          onDelete={onDelete}
          onDownloadPDF={() => toast.info(`Generating PDF report for ${category.name}...`)}
        />
      </td>
    </tr>
  );
}
