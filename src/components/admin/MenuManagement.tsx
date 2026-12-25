import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  Flame,
  Leaf,
  Upload,
  Image as ImageIcon,
  DollarSign,
  Utensils,
  Layers,
} from 'lucide-react';
import {
  getMenu,
  toggleItemAvailability,
  saveMenuItem,
  deleteMenuItem,
  saveCategory,
  deleteCategory,
  saveItemOption,
  deleteItemOption,
} from '../../lib/api';
import { MenuCategory, MenuItem, ItemOption } from '../../types/database';
import { formatPKR } from '../../utils/calculations';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

export const MenuManagement: React.FC = () => {
  const { role } = useAuth();
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [options, setOptions] = useState<ItemOption[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  // Item Edit Modal
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);

  // Category Edit Modal
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Partial<MenuCategory> | null>(null);
  const [catDeleteChecked, setCatDeleteChecked] = useState(false);
  const [isDeleteAllOpen, setIsDeleteAllOpen] = useState(false);
  const [deleteAllChecked, setDeleteAllChecked] = useState(false);

  // Options Edit Modal for an item
  const [managingOptionsItem, setManagingOptionsItem] = useState<MenuItem | null>(null);
  const [newOptionGroup, setNewOptionGroup] = useState('Portion Size');
  const [newOptionName, setNewOptionName] = useState('');
  const [newOptionDelta, setNewOptionDelta] = useState(0);

  const fetchMenuData = async () => {
    try {
      const data = await getMenu();
      setCategories(data.categories);
      setItems(data.items);
      setOptions(data.options);
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : 'Failed to load menu data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMenuData();
  }, []);

  const handleToggleAvailability = async (item: MenuItem) => {
    try {
      await toggleItemAvailability(item.id, !item.is_available);
      await fetchMenuData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveItem = async () => {
    if (!editingItem || !editingItem.name || !editingItem.price || !editingItem.category_id) {
      alert('Please fill in Item Name, Category, and Price.');
      return;
    }

    try {
      await saveMenuItem({
        ...editingItem,
        name: editingItem.name,
        price: Number(editingItem.price),
        category_id: editingItem.category_id,
      });
      setIsItemModalOpen(false);
      setEditingItem(null);
      await fetchMenuData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save menu item');
    }
  };

  const handleDeleteItem = async (itemId: string, name: string) => {
    if (confirm(`Are you sure you want to delete ${name}?`)) {
      try {
        await deleteMenuItem(itemId);
        await fetchMenuData();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Failed to delete menu item');
      }
    }
  };

  const handleSaveCategory = async () => {
    if (!editingCategory || !editingCategory.name) {
      alert('Category name is required.');
      return;
    }
    try {
      await saveCategory({
        ...editingCategory,
        name: editingCategory.name,
      });
      setIsCatModalOpen(false);
      setEditingCategory(null);
      await fetchMenuData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (catId: string, _name: string) => {
    try {
      await deleteCategory(catId);
      if (selectedCategory === catId) setSelectedCategory('all');
      await fetchMenuData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete category');
    }
  };

  const handleAddOption = async () => {
    if (!managingOptionsItem || !newOptionName.trim()) return;
    try {
      await saveItemOption({
        item_id: managingOptionsItem.id,
        group_name: newOptionGroup,
        name: newOptionName.trim(),
        price_delta: Number(newOptionDelta) || 0,
      });
      setNewOptionName('');
      setNewOptionDelta(0);
      await fetchMenuData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to add option');
    }
  };

  const handleDeleteOption = async (optionId: string) => {
    try {
      await deleteItemOption(optionId);
      await fetchMenuData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete option');
    }
  };

  // Image file upload handler
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingItem) return;

    if (isSupabaseConfigured && supabase) {
      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `menu/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('menu-images')
          .upload(filePath, file);

        if (!uploadError) {
          const { data } = supabase.storage.from('menu-images').getPublicUrl(filePath);
          setEditingItem({ ...editingItem, image_url: data.publicUrl });
          return;
        }
      } catch (err) {
        console.warn('Storage upload fallback', err);
      }
    }

    // Local data URL fallback
    const reader = new FileReader();
    reader.onload = () => {
      setEditingItem({ ...editingItem, image_url: reader.result as string });
    };
    reader.readAsDataURL(file);
  };

  const filteredItems = items.filter((it) =>
    selectedCategory === 'all' ? true : it.category_id === selectedCategory
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-20 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold font-heading text-[#3B2A1E]">
            Menu Catalog &amp; Dishes
          </h2>
          <p className="text-xs text-[#7A6455] mt-0.5">
            Manage live dishes, availability, pricing, and portion customizations.
          </p>
        </div>

        {role === 'admin' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setEditingCategory({ name: '', name_ur: '', display_order: categories.length + 1 });
                setIsCatModalOpen(true);
                setCatDeleteChecked(false);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFFDF9] border border-[#E8DCCB] text-[#7A6455] hover:text-[#3B2A1E] hover:bg-[#F3EBE0] text-xs font-medium transition min-h-[40px] shadow-warm"
            >
              <Plus className="w-3.5 h-3.5 text-[#B98A5E]" />
              <span>New Category</span>
            </button>
            <button
              onClick={() => {
                setIsDeleteAllOpen(true);
                setDeleteAllChecked(false);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F9EBE6] border border-[#F0D0C7] text-[#C2674A] hover:bg-[#F0D0C7] text-xs font-medium transition min-h-[40px] shadow-warm"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete All Categories</span>
            </button>
            <button
              onClick={() => {
                setEditingItem({
                  name: '',
                  name_ur: '',
                  price: 500,
                  category_id: categories[0]?.id || '',
                  is_available: true,
                  is_veg: false,
                  spice_level: 1,
                  display_order: items.length + 1,
                });
                setIsItemModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[40px]"
            >
              <Plus className="w-4 h-4 text-[#FFFDF9]" />
              <span>Add Dish</span>
            </button>
          </div>
        )}
      </div>

      {/* Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 text-xs font-medium rounded-full transition whitespace-nowrap shrink-0 min-h-[36px] ${
            selectedCategory === 'all'
              ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
              : 'bg-[#FFFDF9] text-[#7A6455] hover:bg-[#F3EBE0] border border-[#E8DCCB]'
          }`}
        >
          All Items ({items.length})
        </button>
        {categories.map((cat) => (
          <div key={cat.id} className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 text-xs font-medium rounded-full transition whitespace-nowrap min-h-[36px] ${
                selectedCategory === cat.id
                  ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                  : 'bg-[#FFFDF9] text-[#7A6455] hover:bg-[#F3EBE0] border border-[#E8DCCB]'
              }`}
            >
              {cat.name}
            </button>
            {role === 'admin' && (
              <button
                onClick={() => {
                  setEditingCategory(cat);
                  setIsCatModalOpen(true);
                  setCatDeleteChecked(false);
                }}
                className="p-1.5 text-[#A8947F] hover:text-[#3B2A1E] transition rounded-full"
                title="Edit category"
              >
                <Edit2 className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Menu Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const itemOpts = options.filter((o) => o.item_id === item.id);
          const category = categories.find((c) => c.id === item.category_id);

          return (
            <div
              key={item.id}
              className={`bg-[#FFFDF9] rounded-2xl p-4 sm:p-5 border shadow-warm transition flex flex-col justify-between space-y-4 ${
                !item.is_available
                  ? 'border-[#C2674A]/30 bg-[#F9EBE6]/20 opacity-80'
                  : 'border-[#E8DCCB] hover:border-[#B98A5E]/40'
              }`}
            >
              <div className="space-y-3">
                {/* Header row: Image thumbnail & Title */}
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-xl bg-[#F3EBE0] overflow-hidden shrink-0 border border-[#E8DCCB]">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#B98A5E]">
                        <Utensils className="w-6 h-6 opacity-60" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#A8947F] font-medium">
                      <span>{category?.name || 'Uncategorized'}</span>
                      {item.is_veg && <Leaf className="w-3 h-3 text-[#7A8B5C]" />}
                      {item.spice_level > 0 && (
                        <span className="flex items-center text-[#C2674A] font-medium">
                          {/sweet|dessert|drink|beverage|shake|juice|lassi|smoothie/i.test(category?.name || '')
                            ? `${item.spice_level}🍬`
                            : `${item.spice_level}🌶️`}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold font-heading text-[#3B2A1E] truncate">
                      {item.name}
                    </h3>
                    <p className="text-sm font-semibold tabular-nums text-[#6B4A32]">
                      {formatPKR(item.price)}
                    </p>
                  </div>
                </div>

                {item.description && (
                  <p className="text-xs text-[#7A6455] line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                )}

                {/* Sold-out toggle */}
                <div className="p-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DCCB] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-[#3B2A1E] block">
                      {item.is_available ? 'Available in Kitchen' : 'Sold Out / Inactive'}
                    </span>
                    <span className="text-[11px] text-[#A8947F]">
                      {item.is_available
                        ? 'Customers can order this dish'
                        : 'Greyed out on digital menu'}
                    </span>
                  </div>
                  <button
                    onClick={() => handleToggleAvailability(item)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      item.is_available ? 'bg-[#7A8B5C]' : 'bg-[#E8DCCB]'
                    }`}
                    role="switch"
                    aria-checked={item.is_available}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-warm ring-0 transition duration-200 ease-in-out ${
                        item.is_available ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-2 border-t border-[#E8DCCB]/60 flex items-center justify-between">
                <button
                  onClick={() => setManagingOptionsItem(item)}
                  className="flex items-center gap-1.5 text-xs font-medium text-[#6B4A32] hover:text-[#5A3D29] transition"
                >
                  <Layers className="w-3.5 h-3.5 text-[#B98A5E]" />
                  <span>Options ({itemOpts.length})</span>
                </button>

                {role === 'admin' && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingItem(item);
                        setIsItemModalOpen(true);
                      }}
                      className="p-1.5 rounded-full text-[#7A6455] hover:text-[#3B2A1E] hover:bg-[#F3EBE0] transition"
                      title="Edit dish"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.id, item.name)}
                      className="p-1.5 rounded-full text-[#A8947F] hover:text-[#C2674A] hover:bg-[#F9EBE6] transition"
                      title="Delete dish"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Item Modal */}
      {isItemModalOpen && editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[#FFFDF9] rounded-2xl shadow-warm-lg p-6 text-[#3B2A1E] border border-[#E8DCCB] space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DCCB]">
              <h3 className="text-base font-semibold font-heading text-[#3B2A1E]">
                {editingItem.id ? 'Edit Menu Dish' : 'Add New Menu Dish'}
              </h3>
              <button
                onClick={() => {
                  setIsItemModalOpen(false);
                  setEditingItem(null);
                }}
                className="w-8 h-8 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#7A6455] block mb-1">Dish Name (English)</label>
                  <input
                    type="text"
                    value={editingItem.name || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                    placeholder="e.g. Mutton Karahi"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#7A6455] block mb-1">Dish Name (Urdu)</label>
                  <input
                    type="text"
                    value={editingItem.name_ur || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, name_ur: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                    placeholder="Enter value"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#7A6455] block mb-1">Base Price (PKR)</label>
                  <input
                    type="number"
                    value={editingItem.price || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] tabular-nums"
                    min={0}
                    step={10}
                  />
                </div>
                <div>
                  <label className="font-medium text-[#7A6455] block mb-1">Category</label>
                  <select
                    value={editingItem.category_id || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, category_id: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  >
                    <option value="">Select category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-medium text-[#7A6455] block mb-1">Description</label>
                <textarea
                  value={editingItem.description || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  rows={2}
                  placeholder="Fresh tomatoes, ginger, green chilies, freshly crushed spices..."
                />
              </div>

              {/* Image URL & Upload */}
              <div>
                <label className="font-medium text-[#7A6455] block mb-1">Image Asset</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editingItem.image_url || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, image_url: e.target.value })}
                    placeholder="/src/assets/images/... or https://..."
                    className="flex-1 p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] text-xs"
                  />
                  <label className="px-3.5 py-2.5 rounded-xl bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] cursor-pointer font-medium flex items-center gap-1.5 transition">
                    <Upload className="w-3.5 h-3.5 text-[#6B4A32]" />
                    <span>Upload</span>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Tags & Spice */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="is-veg-check"
                    checked={editingItem.is_veg || false}
                    onChange={(e) => setEditingItem({ ...editingItem, is_veg: e.target.checked })}
                    className="w-4 h-4 text-[#6B4A32] accent-[#6B4A32] rounded"
                  />
                  <label htmlFor="is-veg-check" className="font-medium text-[#3B2A1E]">
                    Vegetarian Dish
                  </label>
                </div>

                {(() => {
                  const selectedCat = categories.find((c) => c.id === editingItem.category_id);
                  const isSweet = /sweet|dessert|drink|beverage|shake|juice|lassi|smoothie/i.test(
                    selectedCat?.name || ''
                  );
                  if (isSweet) {
                    return (
                      <div>
                        <label className="font-medium text-[#7A6455] block mb-1">Sweetness Level</label>
                        <select
                          value={editingItem.spice_level ?? 0}
                          onChange={(e) =>
                            setEditingItem({ ...editingItem, spice_level: Number(e.target.value) })
                          }
                          className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E]"
                        >
                          <option value={0}>0 - Not Sweet</option>
                          <option value={1}>1 - Lightly Sweet</option>
                          <option value={2}>2 - Medium Sweet</option>
                          <option value={3}>3 - Extra Sweet</option>
                        </select>
                      </div>
                    );
                  }
                  return (
                    <div>
                      <label className="font-medium text-[#7A6455] block mb-1">Spice Level</label>
                      <select
                        value={editingItem.spice_level ?? 0}
                        onChange={(e) =>
                          setEditingItem({ ...editingItem, spice_level: Number(e.target.value) })
                        }
                        className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E]"
                      >
                        <option value={0}>0 - Mild / No Chilli</option>
                        <option value={1}>1 - Medium</option>
                        <option value={2}>2 - Hot / Spicy</option>
                        <option value={3}>3 - Extra Fiery</option>
                      </select>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-[#E8DCCB]">
              <button
                onClick={() => {
                  setIsItemModalOpen(false);
                  setEditingItem(null);
                }}
                className="flex-1 py-2.5 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#7A6455] hover:text-[#3B2A1E] text-xs font-medium min-h-[40px] transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveItem}
                className="flex-1 py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm min-h-[40px] transition"
              >
                Save Dish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Options Management Modal */}
      {managingOptionsItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FFFDF9] rounded-2xl shadow-warm-lg p-6 text-[#3B2A1E] border border-[#E8DCCB] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DCCB]">
              <div>
                <h3 className="text-base font-semibold font-heading text-[#3B2A1E]">
                  Customization Options
                </h3>
                <p className="text-xs text-[#7A6455]">{managingOptionsItem.name}</p>
              </div>
              <button
                onClick={() => setManagingOptionsItem(null)}
                className="w-8 h-8 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* List existing options */}
            <div className="max-h-60 overflow-y-auto space-y-2">
              {options.filter((o) => o.item_id === managingOptionsItem.id).length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FAF6F0] text-center text-xs text-[#A8947F]">
                  No custom options yet for this dish.
                </div>
              ) : (
                options
                  .filter((o) => o.item_id === managingOptionsItem.id)
                  .map((opt) => (
                    <div
                      key={opt.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#3B2A1E]">{opt.name}</span>
                        <span className="text-[#A8947F] text-[10px] block">Group: {opt.group_name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums font-semibold text-[#6B4A32]">
                          {opt.price_delta > 0 ? `+${formatPKR(opt.price_delta)}` : 'Free'}
                        </span>
                        {role === 'admin' && (
                          <button
                            onClick={() => handleDeleteOption(opt.id)}
                            className="p-1 text-[#A8947F] hover:text-[#C2674A] transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
              )}
            </div>

            {/* Add Option Form */}
            {role === 'admin' && (
              <div className="pt-3 border-t border-[#E8DCCB] space-y-2 text-xs">
                <span className="font-semibold text-[#3B2A1E] block text-[11px]">
                  Add New Option / Size
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newOptionGroup}
                    onChange={(e) => setNewOptionGroup(e.target.value)}
                    placeholder="Group (e.g. Portion Size)"
                    className="p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E]"
                  />
                  <input
                    type="text"
                    value={newOptionName}
                    onChange={(e) => setNewOptionName(e.target.value)}
                    placeholder="Name (e.g. 1kg Full)"
                    className="p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={newOptionDelta}
                    onChange={(e) => setNewOptionDelta(Number(e.target.value))}
                    placeholder="Price Delta (PKR)"
                    className="flex-1 p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] tabular-nums"
                  />
                  <button
                    onClick={handleAddOption}
                    className="px-4 py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-xs min-h-[40px] shadow-warm transition"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete All Categories Modal */}
      {isDeleteAllOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#FFFDF9] rounded-2xl shadow-warm-lg p-6 text-[#3B2A1E] border border-[#E8DCCB] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DCCB]">
              <h3 className="text-base font-semibold font-heading text-[#C2674A]">
                Delete All Categories
              </h3>
              <button
                onClick={() => {
                  setIsDeleteAllOpen(false);
                  setDeleteAllChecked(false);
                }}
                className="w-8 h-8 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#7A6455]">
              <p>
                This will delete all{' '}
                <span className="font-semibold text-[#3B2A1E]">{categories.length}</span> categories.
              </p>
              <p>
                Products in these categories:{' '}
                <span className="font-semibold text-[#3B2A1E]">
                  {items.filter((i) => i.category_id).length}
                </span>
                . They will become unassigned.
              </p>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deleteAllChecked}
                  onChange={(e) => setDeleteAllChecked(e.target.checked)}
                  className="w-4 h-4 accent-[#C2674A]"
                />
                <span>I confirm I want to delete all categories.</span>
              </label>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  setIsDeleteAllOpen(false);
                  setDeleteAllChecked(false);
                }}
                className="flex-1 py-2.5 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] text-xs font-medium min-h-[40px] transition"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    for (const c of categories) {
                      await deleteCategory(c.id);
                    }
                    setIsDeleteAllOpen(false);
                    setDeleteAllChecked(false);
                    await fetchMenuData();
                  } catch (err: unknown) {
                    alert(err instanceof Error ? err.message : 'Failed to delete categories');
                  }
                }}
                disabled={!deleteAllChecked || categories.length === 0}
                className="flex-1 py-2.5 rounded-full bg-[#C2674A] hover:bg-[#A8553A] text-[#FFFDF9] text-xs font-medium shadow-warm min-h-[40px] transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Delete All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {isCatModalOpen && editingCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#FFFDF9] rounded-2xl shadow-warm-lg p-6 text-[#3B2A1E] border border-[#E8DCCB] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DCCB]">
              <h3 className="text-base font-semibold font-heading text-[#3B2A1E]">
                {editingCategory.id ? 'Edit Category' : 'New Category'}
              </h3>
              <button
                onClick={() => {
                  setIsCatModalOpen(false);
                  setEditingCategory(null);
                }}
                className="w-8 h-8 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-[#7A6455] block mb-1">Category (English)</label>
                <input
                  type="text"
                  value={editingCategory.name || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  placeholder="e.g. Shinwari Karahi"
                  className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                />
              </div>
              <div>
                <label className="font-medium text-[#7A6455] block mb-1">Category (Urdu)</label>
                <input
                  type="text"
                  value={editingCategory.name_ur || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name_ur: e.target.value })}
                  placeholder="Enter value"
                  className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                />
              </div>
            </div>

            {editingCategory?.id && (
              <div className="pt-2 border-t border-[#E8DCCB] space-y-2 text-xs">
                <p className="text-[#7A6455]">
                  Products in this category:{' '}
                  <span className="font-semibold text-[#3B2A1E]">
                    {items.filter((i) => i.category_id === editingCategory.id).length}
                  </span>
                </p>
                <label className="flex items-center gap-2 text-[#7A6455] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={catDeleteChecked}
                    onChange={(e) => setCatDeleteChecked(e.target.checked)}
                    className="w-4 h-4 accent-[#C2674A]"
                  />
                  <span>I confirm I want to delete this category.</span>
                </label>
                <button
                  onClick={() => {
                    if (editingCategory?.id && editingCategory.name) {
                      handleDeleteCategory(editingCategory.id, editingCategory.name);
                      setIsCatModalOpen(false);
                      setEditingCategory(null);
                      setCatDeleteChecked(false);
                    }
                  }}
                  disabled={!catDeleteChecked}
                  className="w-full py-2.5 rounded-full bg-[#C2674A] hover:bg-[#A8553A] text-[#FFFDF9] text-xs font-medium shadow-warm min-h-[40px] transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Delete Category
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  setIsCatModalOpen(false);
                  setEditingCategory(null);
                  setCatDeleteChecked(false);
                }}
                className="flex-1 py-2.5 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] text-xs font-medium min-h-[40px] transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCategory}
                className="flex-1 py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm min-h-[40px] transition"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
