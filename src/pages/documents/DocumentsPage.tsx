import React, { useEffect, useState, useRef } from 'react';
import { FileText, Upload, Download, Trash2, Share2, Filter, SortAsc, SortDesc, Search, X } from 'lucide-react';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import * as api from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../lib/socket';

type SortOption = 'name' | 'date' | 'size' | 'type';
type FilterOption = 'all' | 'shared' | 'private';
type ViewOption = 'all' | 'recent' | 'shared-with-me' | 'starred' | 'trash';

export const DocumentsPage: React.FC = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterBy, setFilterBy] = useState<FilterOption>('all');
  const [currentView, setCurrentView] = useState<ViewOption>('all');
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPermanentDeleteModal, setShowPermanentDeleteModal] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    if (!user) return setLoading(false)
    setLoading(true)
    try {
      const docs: any = await api.documents.my()
      setDocuments(docs)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const setupSocketListeners = () => {
    const socket = getSocket();
    if (socket && user) {
      socket.emit('identify', user.id);

      // Listen for document updates
      socket.on('document:updated', (data) => {
        if (data.ownerId === user.id) {
          load(); // Reload documents when any document is updated
        }
      });

      socket.on('document:deleted', (data) => {
        if (data.ownerId === user.id) {
          load(); // Reload documents when any document is deleted
        }
      });

      socket.on('document:restored', (data) => {
        if (data.ownerId === user.id) {
          load(); // Reload documents when any document is restored
        }
      });

      socket.on('document:permanently-deleted', (data) => {
        if (data.ownerId === user.id) {
          load(); // Reload documents when any document is permanently deleted
        }
      });
    }
  }

  useEffect(() => {
    load();
    setupSocketListeners();

    // Close dropdowns when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      if (!(event.target as Element).closest('.dropdown-container')) {
        setShowSortMenu(false);
        setShowFilterMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [user])

  const getViewTitle = () => {
    switch (currentView) {
      case 'recent': return 'Recent Files';
      case 'shared-with-me': return 'Shared with Me';
      case 'starred': return 'Starred Documents';
      case 'trash': return 'Trash';
      default: return 'All Documents';
    }
  };

  const getViewDescription = () => {
    switch (currentView) {
      case 'recent': return 'Files modified in the last 7 days';
      case 'shared-with-me': return 'Documents shared with you by others';
      case 'starred': return 'Your favorite documents';
      case 'trash': return 'Deleted documents - restore or permanently delete';
      default: return 'Manage your startup\'s important files';
    }
  };

  const handleShare = async (doc: any) => {
    try {
      const updated = await api.documents.share(doc.id)
      setDocuments(prev => prev.map(d => d.id === updated.id ? updated : d))

      // Emit socket event for real-time updates
      const socket = getSocket();
      if (socket) {
        socket.emit('document:shared', { ...updated, ownerId: user?.id });
      }
    } catch (err) {
      console.error('Share failed:', err);
      alert('Failed to share document. Please try again.');
    }
  }

  const handleDelete = (doc: any) => {
    setDocumentToDelete(doc);
    setShowDeleteModal(true);
  }

  const confirmDelete = async () => {
    if (!documentToDelete) return;

    try {
      const updated = await api.documents.delete(documentToDelete.id)
      setDocuments(prev => prev.map(d => d.id === updated.id ? updated : d))

      // Emit socket event for real-time updates
      const socket = getSocket();
      if (socket) {
        socket.emit('document:deleted', { ...updated, ownerId: user?.id });
      }
    } catch (err) {
      console.error('Delete failed:', err);
      alert('Failed to delete document. Please try again.');
    } finally {
      setShowDeleteModal(false);
      setDocumentToDelete(null);
    }
  }

  const handleRestore = async (doc: any) => {
    try {
      const updated = await api.documents.restore(doc.id)
      setDocuments(prev => prev.map(d => d.id === updated.id ? updated : d))

      // Emit socket event for real-time updates
      const socket = getSocket();
      if (socket) {
        socket.emit('document:restored', { ...updated, ownerId: user?.id });
      }
    } catch (err) {
      console.error('Restore failed:', err);
      alert('Failed to restore document. Please try again.');
    }
  }

  const handlePermanentDelete = (doc: any) => {
    setDocumentToDelete(doc);
    setShowPermanentDeleteModal(true);
  }

  const confirmPermanentDelete = async () => {
    if (!documentToDelete) return;

    try {
      await api.documents.permanentDelete(documentToDelete.id)
      setDocuments(prev => prev.filter(d => d.id !== documentToDelete.id))

      // Emit socket event for real-time updates
      const socket = getSocket();
      if (socket) {
        socket.emit('document:permanently-deleted', { id: documentToDelete.id, ownerId: user?.id });
      }
    } catch (err) {
      console.error('Permanent delete failed:', err);
      alert('Failed to permanently delete document. Please try again.');
    } finally {
      setShowPermanentDeleteModal(false);
      setDocumentToDelete(null);
    }
  }

  const handleDownload = (doc: any) => {
    // documents are served from /uploads
    if (doc.url) {
      // Create a temporary link and trigger download
      const link = document.createElement('a');
      link.href = doc.url;
      link.download = doc.name;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const uploadedDoc = await api.documents.upload(file);
      setDocuments(prev => [...prev, uploadedDoc]);

      // Emit socket event for real-time updates
      const socket = getSocket();
      if (socket) {
        socket.emit('document:uploaded', { ...uploadedDoc, ownerId: user?.id });
      }
    } catch (err) {
      console.error('Upload failed:', err);
      alert('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSort = (option: SortOption) => {
    if (sortBy === option) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(option);
      setSortOrder('desc');
    }
    setShowSortMenu(false);
  };

  const handleFilter = (option: FilterOption) => {
    setFilterBy(option);
    setShowFilterMenu(false);
  };

  // Calculate storage information
  const totalSize = documents.reduce((sum, doc) => {
    const size = parseFloat(doc.size) || 0;
    return sum + size;
  }, 0);

  const totalSizeGB = (totalSize / (1024 * 1024 * 1024)).toFixed(2);
  const availableGB = '20.00'; // Assuming 20GB total storage
  const usedPercentage = Math.min((parseFloat(totalSizeGB) / parseFloat(availableGB)) * 100, 100);

  // Filter and sort documents based on current view
  const filteredAndSortedDocuments = documents
    .filter(doc => {
      // View-based filtering
      let matchesView = true;
      switch (currentView) {
        case 'recent':
          // Show documents from last 7 days (not deleted)
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          matchesView = new Date(doc.lastModified) > sevenDaysAgo && !doc.deleted;
          break;
        case 'shared-with-me':
          // Show shared documents (not deleted)
          matchesView = doc.shared === true && !doc.deleted;
          break;
        case 'starred':
          // Show all non-deleted documents (placeholder for future starred feature)
          matchesView = !doc.deleted;
          break;
        case 'trash':
          // Show only deleted documents
          matchesView = doc.deleted === true;
          break;
        default:
          // All documents - show non-deleted
          matchesView = !doc.deleted;
      }

      // Search filter
      const matchesSearch = searchQuery === '' ||
        doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.type.toLowerCase().includes(searchQuery.toLowerCase());

      // Type filter (only applies to non-trash views)
      const matchesFilter = currentView === 'trash' || filterBy === 'all' ||
        (filterBy === 'shared' && doc.shared) ||
        (filterBy === 'private' && !doc.shared);

      return matchesView && matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'date':
          aValue = new Date(a.lastModified);
          bValue = new Date(b.lastModified);
          break;
        case 'size':
          aValue = parseFloat(a.size) || 0;
          bValue = parseFloat(b.size) || 0;
          break;
        case 'type':
          aValue = a.type.toLowerCase();
          bValue = b.type.toLowerCase();
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{getViewTitle()}</h1>
          <p className="text-gray-600">{getViewDescription()}</p>
        </div>

        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleUpload}
            className="hidden"
            accept=".pdf,.doc,.docx,.txt,.xlsx,.xls,.ppt,.pptx,.jpg,.jpeg,.png"
          />
          <Button
            leftIcon={<Upload size={18} />}
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? 'Uploading...' : 'Upload Document'}
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Storage info */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <h2 className="text-lg font-medium text-gray-900">Storage</h2>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Used</span>
                <span className="font-medium text-gray-900">{totalSizeGB} GB</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full">
                <div className="h-2 bg-primary-600 rounded-full" style={{ width: `${usedPercentage}%` }}></div>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Available</span>
                <span className="font-medium text-gray-900">{(parseFloat(availableGB) - parseFloat(totalSizeGB)).toFixed(2)} GB</span>
              </div>
            </div>
            
            <div className="pt-4 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-900 mb-2">Quick Access</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setCurrentView('all')}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                    currentView === 'all'
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  All Documents
                </button>
                <button
                  onClick={() => setCurrentView('recent')}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                    currentView === 'recent'
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Recent Files
                </button>
                <button
                  onClick={() => setCurrentView('shared-with-me')}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                    currentView === 'shared-with-me'
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Shared with Me
                </button>
                <button
                  onClick={() => setCurrentView('starred')}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                    currentView === 'starred'
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Starred
                </button>
                <button
                  onClick={() => setCurrentView('trash')}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md ${
                    currentView === 'trash'
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Trash
                </button>
              </div>
            </div>
          </CardBody>
        </Card>
        
        {/* Document list */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-medium text-gray-900">{getViewTitle()}</h2>
                <div className="flex items-center gap-2">
                  <div className="relative dropdown-container">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSortMenu(!showSortMenu)}
                      leftIcon={sortOrder === 'asc' ? <SortAsc size={16} /> : <SortDesc size={16} />}
                    >
                      Sort by {sortBy}
                    </Button>
                    {showSortMenu && (
                      <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-10">
                        <div className="py-1">
                          {[
                            { key: 'date', label: 'Date Modified' },
                            { key: 'name', label: 'Name' },
                            { key: 'size', label: 'Size' },
                            { key: 'type', label: 'Type' }
                          ].map(option => (
                            <button
                              key={option.key}
                              onClick={() => handleSort(option.key as SortOption)}
                              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="relative dropdown-container">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowFilterMenu(!showFilterMenu)}
                      leftIcon={<Filter size={16} />}
                    >
                      {filterBy === 'all' ? 'Filter' : filterBy.charAt(0).toUpperCase() + filterBy.slice(1)}
                    </Button>
                    {showFilterMenu && (
                      <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-10">
                        <div className="py-1">
                          {[
                            { key: 'all', label: 'All Documents' },
                            { key: 'shared', label: 'Shared Only' },
                            { key: 'private', label: 'Private Only' }
                          ].map(option => (
                            <button
                              key={option.key}
                              onClick={() => handleFilter(option.key as FilterOption)}
                              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="relative">
                <Input
                  placeholder="Search documents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  startAdornment={<Search size={18} />}
                  fullWidth
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </CardHeader>
            <CardBody>
              <div className="space-y-2">
                {!loading && filteredAndSortedDocuments.length === 0 && (
                  <div className="p-8 text-center text-gray-500">
                    {currentView === 'trash'
                      ? 'Trash is empty'
                      : documents.length === 0
                        ? 'No documents yet'
                        : 'No documents match your search criteria'
                    }
                  </div>
                )}

                {filteredAndSortedDocuments.map(doc => (
                  <div
                    key={doc.id}
                    className="flex items-center p-4 hover:bg-gray-50 rounded-lg transition-colors duration-200"
                  >
                    <div className="p-2 bg-primary-50 rounded-lg mr-4">
                      <FileText size={24} className="text-primary-600" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                          {doc.name}
                        </h3>
                        {doc.shared && (
                          <Badge variant="secondary" size="sm">Shared</Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                        <span>{doc.type}</span>
                        <span>{doc.size}</span>
                        <span>Modified {new Date(doc.lastModified).toLocaleDateString()}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      {currentView === 'trash' ? (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-2 text-green-600 hover:text-green-700"
                            aria-label="Restore"
                            onClick={() => handleRestore(doc)}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
                              <path d="M21 3v5h-5"/>
                              <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
                              <path d="M8 16H3v5"/>
                            </svg>
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-2 text-error-600 hover:text-error-700"
                            aria-label="Permanently Delete"
                            onClick={() => handlePermanentDelete(doc)}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 6h18"/>
                              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                              <line x1="10" y1="11" x2="10" y2="17"/>
                              <line x1="14" y1="11" x2="14" y2="17"/>
                            </svg>
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-2"
                            aria-label="Download"
                            onClick={() => handleDownload(doc)}
                          >
                            <Download size={18} />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-2"
                            aria-label="Share"
                            onClick={() => handleShare(doc)}
                          >
                            <Share2 size={18} />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            className="p-2 text-error-600 hover:text-error-700"
                            aria-label="Delete"
                            onClick={() => handleDelete(doc)}
                          >
                            <Trash2 size={18} />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDocumentToDelete(null);
        }}
        title="Move to Trash"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteModal(false);
                setDocumentToDelete(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Move to Trash
            </Button>
          </>
        }
      >
        <p className="text-gray-600">
          Are you sure you want to move <strong>"{documentToDelete?.name}"</strong> to trash?
          You can restore it later from the Trash section.
        </p>
      </Modal>

      {/* Permanent Delete Confirmation Modal */}
      <Modal
        isOpen={showPermanentDeleteModal}
        onClose={() => {
          setShowPermanentDeleteModal(false);
          setDocumentToDelete(null);
        }}
        title="Permanently Delete"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setShowPermanentDeleteModal(false);
                setDocumentToDelete(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={confirmPermanentDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Permanently
            </Button>
          </>
        }
      >
        <p className="text-gray-600">
          Are you sure you want to permanently delete <strong>"{documentToDelete?.name}"</strong>?
          This action cannot be undone and the file will be completely removed from the system.
        </p>
      </Modal>
    </div>
  );
};