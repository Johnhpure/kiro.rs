import { useState } from 'react'
import { toast } from 'sonner'
import {
  RefreshCw,
  ChevronUp,
  ChevronDown,
  Wallet,
  Trash2,
  Check,
  X,
  Clock,
  Shield,
  AlertCircle,
} from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { CredentialStatusItem } from '@/types/api'
import {
  useSetDisabled,
  useSetPriority,
  useResetFailure,
  useDeleteCredential,
} from '@/hooks/use-credentials'

interface CredentialCardProps {
  credential: CredentialStatusItem
  onViewBalance: (id: number) => void
}

function formatAuthMethodLabel(authMethod: string | null): string {
  if (!authMethod) return '未知'
  if (authMethod.toLowerCase() === 'idc') return 'IdC/Builder-ID/IAM'
  return authMethod
}

export function CredentialCard({ credential, onViewBalance }: CredentialCardProps) {
  const [editingPriority, setEditingPriority] = useState(false)
  const [priorityValue, setPriorityValue] = useState(String(credential.priority))
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  const setDisabled = useSetDisabled()
  const setPriority = useSetPriority()
  const resetFailure = useResetFailure()
  const deleteCredential = useDeleteCredential()

  const handleToggleDisabled = () => {
    setDisabled.mutate(
      { id: credential.id, disabled: !credential.disabled },
      {
        onSuccess: (res) => {
          toast.success(res.message)
        },
        onError: (err) => {
          toast.error('操作失败: ' + (err as Error).message)
        },
      }
    )
  }

  const handlePriorityChange = () => {
    const newPriority = parseInt(priorityValue, 10)
    if (isNaN(newPriority) || newPriority < 0) {
      toast.error('优先级必须是非负整数')
      return
    }
    setPriority.mutate(
      { id: credential.id, priority: newPriority },
      {
        onSuccess: (res) => {
          toast.success(res.message)
          setEditingPriority(false)
        },
        onError: (err) => {
          toast.error('操作失败: ' + (err as Error).message)
        },
      }
    )
  }

  const handleReset = () => {
    resetFailure.mutate(credential.id, {
      onSuccess: (res) => {
        toast.success(res.message)
      },
      onError: (err) => {
        toast.error('Operation failed: ' + (err as Error).message)
      },
    })
  }

  const handleDelete = () => {
    deleteCredential.mutate(credential.id, {
      onSuccess: (res) => {
        toast.success(res.message)
        setShowDeleteDialog(false)
      },
      onError: (err) => {
        toast.error('删除失败: ' + (err as Error).message)
      },
    })
  }

  const formatExpiry = (expiresAt: string | null) => {
    if (!expiresAt) return '未知'
    const date = new Date(expiresAt)
    const now = new Date()
    const diff = date.getTime() - now.getTime()
    if (diff < 0) return '已过期'
    const minutes = Math.floor(diff / 60000)
    if (minutes < 60) return `${minutes} 分钟`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours} 小时`
    return `${Math.floor(hours / 24)} 天`
  }

  const isExpiringSoon = () => {
    if (!credential.expiresAt) return false
    const diff = new Date(credential.expiresAt).getTime() - Date.now()
    return diff > 0 && diff < 3600000 // Less than 1 hour
  }

  return (
    <>
      <Card
        className={`relative overflow-hidden transition-all duration-200 ${
          credential.isCurrent
            ? 'ring-2 ring-primary/50 border-primary/30'
            : credential.disabled
            ? 'opacity-60'
            : 'hover:border-border/80'
        }`}
      >
        {/* Current indicator */}
        {credential.isCurrent && (
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary/50 via-primary to-primary/50" />
        )}

        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-lg font-semibold">#{credential.id}</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {credential.isCurrent && (
                  <Badge variant="success" className="text-[10px] px-1.5">
                    当前
                  </Badge>
                )}
                {credential.disabled && (
                  <Badge variant="destructive" className="text-[10px] px-1.5">
                    已禁用
                  </Badge>
                )}
                {credential.failureCount > 0 && (
                  <Badge variant="warning" className="text-[10px] px-1.5">
                    {credential.failureCount} 次失败
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-muted-foreground">启用</span>
              <Switch
                checked={!credential.disabled}
                onCheckedChange={handleToggleDisabled}
                disabled={setDisabled.isPending}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {/* Priority */}
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <ChevronUp className="h-3 w-3" />
                优先级
              </span>
              {editingPriority ? (
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    value={priorityValue}
                    onChange={(e) => setPriorityValue(e.target.value)}
                    className="h-7 w-14 text-sm font-mono px-2"
                    min="0"
                    autoFocus
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0"
                    onClick={handlePriorityChange}
                    disabled={setPriority.isPending}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0"
                    onClick={() => {
                      setEditingPriority(false)
                      setPriorityValue(String(credential.priority))
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <button
                  className="font-mono font-medium hover:text-primary transition-colors cursor-pointer text-left"
                  onClick={() => setEditingPriority(true)}
                >
                  {credential.priority}
                </button>
              )}
            </div>

            {/* Auth Method */}
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Shield className="h-3 w-3" />
                认证方式
              </span>
              <span className="font-medium truncate block">
                {formatAuthMethodLabel(credential.authMethod)}
              </span>
            </div>

            {/* Token Expiry */}
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Token 有效期
              </span>
              <span
                className={`font-medium ${
                  isExpiringSoon() ? 'text-warning' : ''
                }`}
              >
                {formatExpiry(credential.expiresAt)}
              </span>
            </div>

            {/* Failures */}
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                失败次数
              </span>
              <span
                className={`font-medium ${
                  credential.failureCount > 0 ? 'text-destructive' : ''
                }`}
              >
                {credential.failureCount}
              </span>
            </div>
          </div>

          {/* Profile ARN Badge */}
          {credential.hasProfileArn && (
            <Badge variant="secondary" className="text-[10px]">
              有 Profile ARN
            </Badge>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-1.5 pt-3 border-t">
            <Button
              size="sm"
              variant="outline"
              onClick={handleReset}
              disabled={resetFailure.isPending || credential.failureCount === 0}
              className="h-8 text-xs gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              重置失败
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const newPriority = Math.max(0, credential.priority - 1)
                setPriority.mutate(
                  { id: credential.id, priority: newPriority },
                  {
                    onSuccess: (res) => toast.success(res.message),
                    onError: (err) =>
                      toast.error('操作失败: ' + (err as Error).message),
                  }
                )
              }}
              disabled={setPriority.isPending || credential.priority === 0}
              className="h-8 w-8 p-0"
              title="提高优先级"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const newPriority = credential.priority + 1
                setPriority.mutate(
                  { id: credential.id, priority: newPriority },
                  {
                    onSuccess: (res) => toast.success(res.message),
                    onError: (err) =>
                      toast.error('操作失败: ' + (err as Error).message),
                  }
                )
              }}
              disabled={setPriority.isPending}
              className="h-8 w-8 p-0"
              title="降低优先级"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="default"
              onClick={() => onViewBalance(credential.id)}
              className="h-8 text-xs gap-1.5"
            >
              <Wallet className="h-3.5 w-3.5" />
              查看余额
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setShowDeleteDialog(true)}
              disabled={!credential.disabled}
              className="h-8 w-8 p-0 ml-auto"
              title={!credential.disabled ? '需要先禁用凭据才能删除' : '删除凭据'}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除凭据</DialogTitle>
            <DialogDescription>
              您确定要删除凭据 #{credential.id} 吗？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              disabled={deleteCredential.isPending}
            >
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteCredential.isPending}
            >
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
