import React, { useEffect, useState } from 'react';
import {
  closeSessionForTable,
  createTable,
  deleteTable,
  generateSessionForTable,
  renameTable,
  subscribeTables,
} from '../../../../server/services/tablesService.js';
import { LIMITS } from '../../utils/constants.js';

export default function TablesPanel() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState('');
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [confirmCloseId, setConfirmCloseId] = useState('');
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const unsubscribe = subscribeTables(
      (items) => {
        setTables(items);
        setLoading(false);
      },
      () => {
        setLoading(false);
        setErrorMsg('Gagal memuat daftar meja.');
      }
    );
    return unsubscribe;
  }, []);

  function clearMessages() {
    setFeedback('');
    setErrorMsg('');
  }

  async function handleAddTable(event) {
    event.preventDefault();
    clearMessages();
    const cleaned = newName.trim();
    if (!cleaned) {
      setErrorMsg('Nama meja wajib diisi.');
      return;
    }

    setBusyId('__create__');
    try {
      await createTable(cleaned);
      setNewName('');
      setFeedback(`Meja "${cleaned}" ditambahkan.`);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal menambah meja.');
    } finally {
      setBusyId('');
    }
  }

  async function handleSaveRename(tableId) {
    clearMessages();
    const cleaned = editingName.trim();
    if (!cleaned) {
      setErrorMsg('Nama meja tidak boleh kosong.');
      return;
    }

    setBusyId(tableId);
    try {
      await renameTable(tableId, cleaned);
      setEditingId('');
      setEditingName('');
      setFeedback('Nama meja diperbarui.');
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal mengubah nama meja.');
    } finally {
      setBusyId('');
    }
  }

  async function handleGenerateCode(table) {
    clearMessages();
    setBusyId(table.id);
    try {
      const result = await generateSessionForTable(table);
      setFeedback(`Kode sesi untuk ${table.name}: ${result.code}`);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal generate kode.');
    } finally {
      setBusyId('');
    }
  }

  async function handleCloseSession(table) {
    clearMessages();
    setBusyId(table.id);
    try {
      await closeSessionForTable(table);
      setConfirmCloseId('');
      setFeedback(`Sesi ${table.name} ditutup.`);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal menutup sesi.');
    } finally {
      setBusyId('');
    }
  }

  async function handleDeleteTable(table) {
    clearMessages();
    setBusyId(table.id);
    try {
      await deleteTable(table);
      setConfirmDeleteId('');
      setFeedback(`Meja "${table.name}" dihapus.`);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal menghapus meja.');
    } finally {
      setBusyId('');
    }
  }

  async function handleCopyCode(code) {
    clearMessages();
    try {
      await navigator.clipboard.writeText(code);
      setFeedback(`Kode ${code} disalin.`);
    } catch {
      setFeedback(`Kode aktif: ${code}`);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleAddTable} className="flex flex-wrap gap-2 border border-gray-300 p-4">
        <input
          type="text"
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          maxLength={LIMITS.TABLE_NAME_MAX}
          placeholder="Nama meja (contoh: Meja 1)"
          className="min-w-[200px] flex-1 border border-gray-400 px-3 py-2 text-sm focus:border-black focus:outline-none"
        />
        <button
          type="submit"
          disabled={busyId === '__create__'}
          className="border border-black bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {busyId === '__create__' ? 'Menyimpan...' : 'Tambah Meja'}
        </button>
      </form>

      {feedback && (
        <p className="border border-gray-300 bg-gray-50 p-3 text-sm text-gray-900">
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p className="border border-gray-500 bg-gray-100 p-3 text-sm text-black">
          {errorMsg}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-gray-600">Memuat daftar meja...</p>
      ) : tables.length === 0 ? (
        <p className="border border-gray-300 p-6 text-center text-sm text-gray-600">
          Belum ada meja. Tambahkan meja pertama di atas.
        </p>
      ) : (
        <div className="space-y-3">
          {tables.map((table) => {
            const isActive = table.status === 'active' && Boolean(table.activeCode);
            const isBusy = busyId === table.id;

            return (
              <div key={table.id} className="space-y-3 border border-gray-300 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    {editingId === table.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(event) => setEditingName(event.target.value)}
                          maxLength={LIMITS.TABLE_NAME_MAX}
                          className="border border-gray-400 px-2 py-1 text-sm focus:border-black focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveRename(table.id)}
                          className="border border-black bg-black px-3 py-1 text-xs text-white"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId('');
                            setEditingName('');
                          }}
                          className="border border-gray-400 px-3 py-1 text-xs"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <h3 className="text-base font-bold">{table.name}</h3>
                    )}

                    <p className="text-xs text-gray-600">
                      Status: {isActive ? 'Aktif' : 'Kosong'}
                    </p>
                  </div>

                  {isActive && (
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-gray-600">Kode Sesi</p>
                      <p className="font-mono text-2xl font-bold tracking-widest">
                        {table.activeCode}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-gray-200 pt-3">
                  {!isActive ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleGenerateCode(table)}
                      className="border border-black bg-black px-3 py-2 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                    >
                      Generate Kode
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(table.activeCode)}
                        className="border border-gray-400 px-3 py-2 text-xs hover:bg-gray-100"
                      >
                        Salin Kode
                      </button>

                      {confirmCloseId === table.id ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCloseSession(table)}
                            className="border border-black bg-black px-3 py-2 text-xs text-white"
                          >
                            Ya, Tutup Sesi
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCloseId('')}
                            className="border border-gray-400 px-3 py-2 text-xs"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmCloseId(table.id)}
                          className="border border-gray-400 px-3 py-2 text-xs hover:bg-gray-100"
                        >
                          Tutup Sesi
                        </button>
                      )}
                    </>
                  )}

                  {editingId !== table.id && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setEditingId(table.id);
                        setEditingName(table.name);
                      }}
                      className="border border-gray-400 px-3 py-2 text-xs hover:bg-gray-100"
                    >
                      Ubah Nama
                    </button>
                  )}

                  {!isActive && (
                    confirmDeleteId === table.id ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteTable(table)}
                          className="border border-black bg-black px-3 py-2 text-xs text-white"
                        >
                          Ya, Hapus Meja
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId('')}
                          className="border border-gray-400 px-3 py-2 text-xs"
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(table.id)}
                        className="border border-gray-400 px-3 py-2 text-xs hover:bg-gray-100"
                      >
                        Hapus
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
