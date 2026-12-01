import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUnits } from '../../api/services/units/hooks';
import { useProcesses } from '../../api/services/processes/hooks';
import { useMaterials } from '../../api/services/materials/hooks';
import { useProducts } from '../../api/services/products/hooks';
import { useVendors } from '../../api/services/vendors/hooks';
import {
  useIndent,
  useCreateIndent,
  useUpdateIndent,
  useAdminEditIndent,
} from '../../api/services/indents/hooks';
import { IndentForm } from './components/IndentForm';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useToasts } from '../../components/ui/toast';
import { useAuthStore } from '../../store/authStore';
import { AppPermission } from '../../constants/permissions';

export const IndentFormPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const { show } = useToasts();

  const { data: indent, isLoading: isFetching } = useIndent(id || '');

  // PARALLELIZE MASTER DATA FETCHING (Eliminates waterfall when rendering IndentForm)
  useUnits({ page: 1, limit: 1000 });
  useProcesses({ page: 1, limit: 1000 });
  useMaterials({ page: 1, limit: 1000 });
  useProducts({ page: 1, limit: 1000 });
  useVendors({ page: 1, limit: 1000 });
  const { mutate: createIndent, isPending: isCreating } = useCreateIndent();
  const { mutate: updateIndent, isPending: isUpdating } = useUpdateIndent();
  const { mutate: adminEditIndent, isPending: isAdminUpdating } = useAdminEditIndent();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const isAdmin = hasPermission(AppPermission.SETTINGS_MANAGE);
  const isAdminOverrideEdit = Boolean(
    isEdit && isAdmin && indent && indent.currentState !== 'DRAFT',
  );

  const handleSubmit = (data: { indent: any; costSheet: any }) => {
    if (isEdit && id) {
      const mutateFn = isAdminOverrideEdit ? adminEditIndent : updateIndent;
      mutateFn(
        { id, payload: data },
        {
          onSuccess: () => {
            try {
              localStorage.removeItem(`indent_draft_backup_${id}`);
            } catch {
              // Ignore
            }
            show('success', 'Indent updated successfully!');
            navigate(`/indents/${id}`);
          },
          onError: (err: any) => {
            let errMsg = 'An unknown error occurred';
            if (err.errors && Array.isArray(err.errors)) {
              errMsg = err.errors.join('\n');
            } else if (Array.isArray(err.message)) {
              errMsg = err.message.join('\n');
            } else if (err.message) {
              errMsg = err.message;
            }
            if (err.statusCode === 408 || errMsg.toLowerCase().includes('timed out')) {
              errMsg = 'Database operation timed out. All your entered data is preserved. Please click Update Transaction again to retry.';
            }
            show('error', `Update Failed: ${errMsg}`);
            console.error('Update failed:', err);
          },
        },
      );
    } else {
      createIndent(data, {
        onSuccess: (newIndent: any) => {
          // Robust extraction of ID since backend might return { id }, { data: { id } }, or just ID string.
          let targetId = '';
          if (newIndent && typeof newIndent === 'object') {
            targetId = newIndent.id || (newIndent.data && newIndent.data.id);
          } else if (typeof newIndent === 'string') {
            targetId = newIndent;
          }

          if (!targetId) {
            console.error('Create transaction succeeded but no valid transaction ID was returned.');
            return;
          }
          show('success', 'Indent created successfully!');
          navigate(`/indents/${targetId}`);
        },
        onError: (err: any) => {
          let errMsg = 'An unknown error occurred';
          if (err.errors && Array.isArray(err.errors)) {
            errMsg = err.errors.join('\n');
          } else if (Array.isArray(err.message)) {
            errMsg = err.message.join('\n');
          } else if (err.message) {
            errMsg = err.message;
          }
          show('error', `Validation Error: ${errMsg}`);
          console.error('Backend validation failed:', err);
        },
      });
    }
  };

  if (isEdit && isFetching) {
    return <div className="flex justify-center p-12">Loading indent...</div>;
  }

  if (isEdit && indent && indent.currentState !== 'DRAFT' && !isAdmin) {
    return (
      <div className="bg-surface-card rounded-xl p-8 border border-border-default text-center space-y-4 max-w-lg mx-auto mt-12">
        <h2 className="text-xl font-bold text-text-primary">Indent Is Locked</h2>
        <p className="text-text-secondary text-sm">
          This indent has already been submitted (current status:{' '}
          {indent.currentState?.replace(/_/g, ' ')}). Design modifications are only permitted while
          the indent is in Draft status.
        </p>
        <Button variant="primary" onClick={() => navigate(`/indents/${id}`)}>
          View Indent Details
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/indents')} className="p-2">
          <ArrowLeft size={16} />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            {isEdit ? `Edit Indent ${indent?.indentNumber}` : 'Create New Indent'}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            {isEdit
              ? 'Update the material requirements'
              : 'Define new material requirements for production'}
          </p>
        </div>
      </div>

      {isAdminOverrideEdit && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-sm">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Admin Override Edit Mode</p>
            <p className="text-xs opacity-90">
              You are editing an indent in stage{' '}
              <strong>{indent?.currentState?.replace(/_/g, ' ')}</strong>. All changes will be
              saved without altering the workflow stage and recorded in the Audit Trail.
            </p>
          </div>
        </div>
      )}

      <IndentForm
        initialData={indent}
        onSubmit={handleSubmit}
        isLoading={isCreating || isUpdating || isAdminUpdating}
      />
    </div>
  );
};
