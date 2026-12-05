// 邀请分享：Glisse Modal + 短链复制 + 二维码
import { useEffect, useState } from 'react'
import { Button, Input, Modal } from 'glisse'
import { IconCheck, IconCopy, IconQrcode } from '@tabler/icons-react'
import QRCode from 'qrcode'
import { copyText } from '../lib/notice'

interface SharePopoverProps {
  roomId: string
}

export function SharePopover({ roomId }: SharePopoverProps) {
  const [opened, setOpened] = useState(false)
  const [qr, setQr] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const link = `${window.location.origin}/#/room/${roomId}`

  useEffect(() => {
    if (!opened || qr) return
    void QRCode.toDataURL(link, { margin: 1, width: 240, color: { dark: '#9a5489', light: '#ffffff' } })
      .then(setQr)
      .catch(() => setQr(null))
  }, [opened, link, qr])

  const handleCopy = async () => {
    const ok = await copyText(link)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <>
      <Button icon={<IconQrcode />} onClick={() => setOpened(true)}>
        分享邀请
      </Button>
      <Modal open={opened} onOpenChange={setOpened} size="sm">
        <Modal.Header>
          <Modal.Title>邀请成员加入「序时」协同</Modal.Title>
          <Modal.Close />
        </Modal.Header>
        <Modal.Body>
          <div className="sc-stack sc-stack--sm" style={{ alignItems: 'center' }}>
            <Input
              aria-label="房间邀请链接"
              readOnly
              value={link}
              onValueChange={() => {}}
              style={{ width: '100%' }}
              trailing={
                <Button
                  variant={copied ? 'filled' : 'glass'}
                  icon={copied ? <IconCheck /> : <IconCopy />}
                  onClick={() => void handleCopy()}
                >
                  {copied ? '已复制' : '复制'}
                </Button>
              }
            />
            {qr && (
              <img
                src={qr}
                alt="房间邀请二维码"
                style={{ width: 200, height: 200, borderRadius: 12, display: 'block' }}
              />
            )}
            <div className="sc-text-xs sc-dimmed" style={{ textAlign: 'center' }}>
              微信/QQ扫码或转发链接，成员无需注册即可涂抹时间
            </div>
          </div>
        </Modal.Body>
      </Modal>
    </>
  )
}
