import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useToast } from "@/hooks/useToast";
import { useFinancialStore } from "@/stores/useFinancialStore";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/common/data-table/DataTable";
import GlobalLoading from "@/components/common/GlobalLoading";
import CategoryTag from "@/components/common/CategoryTag";
import CategoryAlerts from "@/pages/categories/components/CategoryAlerts";
import CategoryDialog from "@/pages/categories/components/CategoryDialog";
import PageHeader from "@/components/common/PageHeader";
import ActionButtonGroup from "@/components/common/ActionButtonGroup";

import { Trash2, Pencil, Plus } from "lucide-react";

import type { Category } from "@/types";
import type { CategoryFormData } from "@/pages/categories/category.schema";

export default function Categories() {
  const { notify } = useToast();
  const userId = useAuthStore((state) => state.user?.id);

  const categories = useFinancialStore((state) => state.categories);
  const loadCategories = useFinancialStore((state) => state.loadCategories);
  const createCategory = useFinancialStore((state) => state.createCategory);
  const updateCategory = useFinancialStore((state) => state.updateCategory);
  const deleteCategory = useFinancialStore((state) => state.deleteCategory);
  const loadStatus = useFinancialStore((state) => state.loadStatus.categories);
  const isLoading = loadStatus === "loading";

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null
  );
  const [isActionLoading, setIsActionLoading] = useState(false);

  useEffect(() => {
    if (userId) {
      void loadCategories(userId);
    }
  }, [userId, loadCategories]);

  const handleCreate = () => {
    if (isActionLoading) return;

    setEditingCategory(null);
    setCategoryDialogOpen(true);
  };

  const handleEdit = (category: Category) => {
    if (isActionLoading) return;

    setEditingCategory(category);
    setCategoryDialogOpen(true);
  };

  const onSubmit = async (data: CategoryFormData) => {
    if (!userId || isActionLoading) return false;

    setIsActionLoading(true);

    try {
      const save = editingCategory
        ? updateCategory(editingCategory.id, data.nome, data.cor)
        : createCategory(userId, data.nome, data.cor);
      const success = await save.catch(() => false);
      if (success) {
        notify(
          "success",
          editingCategory ? "Categoria atualizada." : "Categoria criada."
        );
      } else {
        notify(
          "error",
          "Não foi possível salvar a categoria. Tente novamente."
        );
      }

      return success;
    } finally {
      setIsActionLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!categoryToDelete || isActionLoading) return;

    setIsActionLoading(true);

    try {
      const success = await deleteCategory(categoryToDelete.id).catch(
        () => false
      );

      if (success) {
        setCategoryToDelete(null);
        notify("success", "Categoria excluída.");
      } else {
        notify(
          "error",
          "Não foi possível excluir a categoria. Tente novamente."
        );
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const columns: DataTableColumn<Category>[] = [
    {
      id: "name",
      label: "Nome",
      cellClassName: "whitespace-normal wrap-anywhere",
      renderCell: (category) => (
        <CategoryTag name={category.nome} color={category.cor} />
      ),
    },
    {
      id: "actions",
      label: "Ações",
      headerClassName: "w-28 text-center",
      renderCell: (category) => (
        <div className="grid grid-cols-2 items-center gap-2">
          <Button
            className="btn-edit"
            size="icon"
            type="button"
            onClick={() => handleEdit(category)}
            disabled={isActionLoading}
            aria-label={`Editar ${category.nome}`}
          >
            <Pencil />
          </Button>
          <Button
            className="btn-danger"
            size="icon"
            type="button"
            variant="destructive"
            onClick={() => setCategoryToDelete(category)}
            disabled={isActionLoading}
            aria-label={`Excluir ${category.nome}`}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return <GlobalLoading />;
  }

  return (
    <section className="w-full min-w-0">
      <PageHeader
        title="Categoria das despesas"
        description="Gerencie as categorias de suas despesas."
        actions={
          <ActionButtonGroup>
            <Button
              className="btn-ok-w-max"
              type="button"
              onClick={handleCreate}
              disabled={isActionLoading || isLoading}
            >
              <Plus /> <span className="hidden md:inline">Categoria</span>
            </Button>
          </ActionButtonGroup>
        }
      />

      <div className="mt-4 flex min-w-0 flex-col gap-3">
        <h2 id="categories-list-title" className="text-md font-semibold">
          Listagem de categorias
        </h2>

        {loadStatus === "error" ? (
          <p className="text-sm text-destructive">
            A lista de categorias está indisponível. Recarregue a página para
            tentar novamente.
          </p>
        ) : categories.length === 0 ? (
          <Card>
            <CardContent className="text-center text-muted-foreground">
              Nenhuma categoria cadastrada.
            </CardContent>
          </Card>
        ) : (
          <DataTable
            rows={categories}
            columns={columns}
            getRowKey={(category) => category.id}
            labelledBy="categories-list-title"
            tableClassName="table-fixed"
          />
        )}
      </div>

      <CategoryDialog
        open={categoryDialogOpen}
        onOpenChange={(open) => {
          setCategoryDialogOpen(open);
          if (!open) setEditingCategory(null);
        }}
        category={editingCategory}
        isLoading={isLoading}
        isActionLoading={isActionLoading}
        onSubmit={onSubmit}
      />

      <CategoryAlerts
        categoryToDelete={categoryToDelete}
        isActionLoading={isActionLoading}
        onOpenChange={(open) => {
          if (!open && !isActionLoading) setCategoryToDelete(null);
        }}
        onConfirmDelete={confirmDelete}
      />
    </section>
  );
}
