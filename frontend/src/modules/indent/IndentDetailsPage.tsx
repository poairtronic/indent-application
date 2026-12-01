import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useIndent } from '../../api/services/indents/hooks';
import { IndentDetails } from './components/IndentDetails';
import { WorkflowActions } from './components/WorkflowActions';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState } from '../../components/ui/ErrorState';
import { ToastViewport, useToasts } from '../../components/ui/toast';
import { useAuthStore } from '../../store/authStore';
import { ApiError } from '../../api/errors';
import {
  getWorkflowStage,
  formatWorkflowState,
  getWorkflowStateTone,
  getWorkflowProgress,
  getWorkflowAccess,
} from '../../constants/workflow';
import { ArrowLeft, Edit, Printer, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import type { WorkflowState } from '../../constants/workflow';
import { AppPermission } from '../../constants/permissions';
import { UniversalPrintModal, useUniversalPrint } from '../../components/print';
import { SingleIndentPrintSheet } from './components/SingleIndentPrintSheet';

export const IndentDetailsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toasts, show, dismiss } = useToasts();
  const user = useAuthStore((s) => s.user);
  const { data: indent, isLoading, isError, error, refetch } = useIndent(id || '');

  // Clear any stale local storage form backup draft for this indent to guarantee fresh database numbers
  React.useEffect(() => {
    if (id) {
      try {
        localStorage.removeItem(`indent_draft_backup_${id}`);
      } catch {
        // Ignore storage errors
      }
    }
  }, [id]);

  const hasPermission = useAuthStore((s) => s.hasPermission);
  const { isPrintOpen, openPrint, closePrint } = useUniversalPrint();

  const isEditable = React.useMemo(() => {
    if (!indent) return false;
    // Admin can edit at any workflow stage
    if (hasPermission(AppPermission.SETTINGS_MANAGE)) {
      return true;
    }
    // Design team can ONLY edit while the indent is in DRAFT stage
    if (indent.currentState === 'DRAFT') {
      const access = getWorkflowAccess('DRAFT', user);
      return access.canEdit && hasPermission(AppPermission.INDENT_EDIT);
    }
    // Accounts can verify/enter actual costs during ACCOUNTS_COST_VERIFICATION and ACTUAL_COST_UPDATED
    if (
      indent.currentState === 'ACCOUNTS_COST_VERIFICATION' ||
      indent.currentState === 'ACTUAL_COST_UPDATED'
    ) {
      const access = getWorkflowAccess(indent.currentState as any, user);
      return (
        access.canEdit &&
        (hasPermission(AppPermission.ACCOUNTS_VERIFY) ||
          hasPermission(AppPermission.ACCOUNTS_CLOSE))
      );
    }
    return false;
  }, [indent, user, hasPermission]);

  if (isLoading) {
    return (
      <div className="flex justify-center p-12">
        <div className="flex items-center gap-3 text-text-muted">
          <div className="w-5 h-5 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
          Loading indent details...
        </div>
      </div>
    );
  }

  if (isError) {
    const apiError = error instanceof ApiError ? error : undefined;
    if (apiError?.isNetworkError || apiError?.isTimeout || apiError?.status === 0) {
      return (
        <ErrorState
          title="Unable to connect to the server"
          message="The backend service may be unavailable. Verify the API server is running, then retry."
          onRetry={() => refetch()}
        />
      );
    }
    if (apiError?.status === 404) {
      return (
        <ErrorState
          title="Indent not found"
          message="The requested indent could not be located."
          onRetry={() => refetch()}
        />
      );
    }
    if (apiError?.isForbidden) {
      return (
        <ErrorState
          title="Access Denied"
          message="You do not have permission to view this indent."
          onRetry={() => refetch()}
        />
      );
    }
    return (
      <ErrorState
        title="Failed to load indent details"
        message={apiError?.message || 'An unexpected error occurred while loading the indent.'}
        onRetry={() => refetch()}
      />
    );
  }

  if (!indent) {
    return (
      <ErrorState
        title="Indent not found"
        message="The requested indent could not be located."
        onRetry={() => refetch()}
      />
    );
  }

  const currentState = indent.currentState as WorkflowState;
  const stage = getWorkflowStage(currentState);
  const progress = getWorkflowProgress(currentState);
  const isCompleted = currentState === 'COMPLETED';

  const handleWorkflowSuccess = () => {
    show('success', 'Workflow action completed successfully.');
  };

  return (
    <div className="space-y-6">
      <ToastViewport toasts={toasts} onDismiss={dismiss} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => navigate('/indents')} className="p-2">
            <ArrowLeft size={16} />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-text-primary">Indent {indent.indentNumber}</h1>
              <Badge tone={getWorkflowStateTone(currentState)}>
                {formatWorkflowState(currentState)}
              </Badge>
            </div>
            <p className="text-sm text-text-secondary mt-1">{stage.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={openPrint}
            className="flex items-center gap-2"
          >
            <Printer size={16} />
            Print
          </Button>
          {isEditable && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(`/indents/${id}/edit`)}
              className="flex items-center gap-2"
            >
              <Edit size={16} />
              Edit
            </Button>
          )}
        </div>
      </div>

      {/* Universal Print Modal / Preview Portal */}
      <UniversalPrintModal
        isOpen={isPrintOpen}
        onClose={closePrint}
        title={`Indent Sheet: ${indent.indentNumber}`}
        orientation="portrait"
      >
        <SingleIndentPrintSheet indent={indent} />
      </UniversalPrintModal>

      {/* Workflow Progress Bar */}
      <div className="bg-surface-card rounded-xl p-4 border border-border-default shadow-card print:hidden">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-accent-primary" />
            <span className="text-sm font-bold text-text-primary">
              Workflow Progress -{' '}
              {stage.loop === 'MANUFACTURING_LOOP' ? 'Manufacturing Loop' : 'Financial Loop'}
            </span>
          </div>
          <span className="text-xs font-medium text-text-secondary">
            Step {progress.currentSequence} of {progress.totalSteps} ({progress.percentage}%)
          </span>
        </div>
        <div className="w-full h-2 bg-surface-elevated rounded-full overflow-hidden">
          <div
            className="h-full bg-accent-primary transition-all duration-500 ease-out rounded-full"
            style={{ width: `${progress.percentage}%` }}
          />
        </div>
        {progress.isLoopBoundary && (
          <div className="flex items-center gap-1 mt-2">
            <CheckCircle size={12} className="text-status-success" />
            <span className="text-[10px] text-status-success font-medium">
              {stage.isTerminalState ? 'Transaction Closed' : 'Loop Boundary Reached'}
            </span>
          </div>
        )}
      </div>

      {/* Workflow Actions */}
      {!isCompleted && (
        <div className="bg-surface-card rounded-xl p-4 border border-border-default shadow-card print:hidden">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle size={16} className="text-accent-primary" />
            <span className="text-sm font-bold text-text-primary">Available Actions</span>
          </div>
          <WorkflowActions
            currentState={currentState}
            indentId={indent.id}
            indentNumber={indent.indentNumber}
            indentRemarks={indent.remarks || undefined}
            workflowHistory={indent.workflowHistory}
            onSuccess={handleWorkflowSuccess}
          />
        </div>
      )}

      {isCompleted && (
        <div className="bg-status-success/10 rounded-xl p-4 border border-status-success/20 flex items-center gap-3">
          <CheckCircle size={20} className="text-status-success" />
          <div>
            <p className="text-sm font-bold text-status-success">Transaction Completed</p>
            <p className="text-xs text-text-secondary">
              This business transaction has been fully completed and archived.
            </p>
          </div>
        </div>
      )}

      {/* Indent Details */}
      <IndentDetails indent={indent} />
    </div>
  );
};
