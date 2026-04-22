'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { experimentsApi, type Experiment, type CreateExperimentPayload } from '@/lib/api'
import { ExperimentRow } from '@/components/experiments/ExperimentRow'
import { ExperimentDetail } from '@/components/experiments/ExperimentDetail'
import { CreateExperimentModal } from '@/components/experiments/CreateExperimentModal'
import toast from 'react-hot-toast'

export default function ExperimentsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const qc = useQueryClient()

  const { data: experiments = [], isLoading } = useQuery({
    queryKey: ['experiments', statusFilter],
    queryFn: () => experimentsApi.list(statusFilter !== 'all' ? { status: statusFilter } : {}),
    refetchInterval: 5000,
  })

  const createMutation = useMutation({
    mutationFn: (payload: CreateExperimentPayload) => experimentsApi.create(payload),
    onSuccess: (exp) => {
      qc.invalidateQueries({ queryKey: ['experiments'] })
      toast.success(`Experiment "${exp.name}" launched!`)
      setShowCreate(false)
    },
    onError: () => toast.error('Failed to create experiment'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => experimentsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['experiments'] })
      toast.success('Experiment deleted')
      setSelectedId(null)
    },
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      experimentsApi.updateStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['experiments'] })
      toast.success('Status updated')
    },
  })

  const selectedExp = experiments.find(e => e.id === selectedId)

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-text">All Experiments</h1>
          <p className="text-xs text-text-3 mt-1">ML-powered decision engine active on all running tests</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-brand-blue hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          + New Experiment
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-bg-2 border border-border rounded-xl p-1 w-fit">
        {['all', 'running', 'paused', 'completed'].map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
              statusFilter === s
                ? 'bg-brand-blue text-white'
                : 'text-text-2 hover:text-text hover:bg-bg-3'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              {['Experiment', 'Status', 'Conversion A / B', 'ML Decision', 'P(B wins)', 'Uplift', 'Days', 'Actions'].map(h => (
                <th key={h} className="text-left text-xs text-text-3 font-medium uppercase tracking-wider px-4 py-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j} className="px-4 py-4">
                      <div className="h-4 bg-bg-3 rounded animate-pulse w-20" />
                    </td>
                  ))}
                </tr>
              ))
            ) : experiments.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-16 text-text-3">
                  <div className="text-3xl mb-3 opacity-40">🧪</div>
                  <div className="text-sm font-medium text-text-2 mb-1">No experiments yet</div>
                  <div className="text-xs">Create your first experiment to get started</div>
                </td>
              </tr>
            ) : (
              experiments.map(exp => (
                <ExperimentRow
                  key={exp.id}
                  experiment={exp}
                  isSelected={selectedId === exp.id}
                  onSelect={() => setSelectedId(selectedId === exp.id ? null : exp.id)}
                  onDelete={() => deleteMutation.mutate(exp.id)}
                  onStatusChange={(status) => statusMutation.mutate({ id: exp.id, status })}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Experiment Detail */}
      {selectedExp && (
        <ExperimentDetail
          experiment={selectedExp}
          onClose={() => setSelectedId(null)}
        />
      )}

      {/* Create Modal */}
      {showCreate && (
        <CreateExperimentModal
          onClose={() => setShowCreate(false)}
          onSubmit={(payload) => createMutation.mutate(payload)}
          isLoading={createMutation.isPending}
        />
      )}
    </div>
  )
}
