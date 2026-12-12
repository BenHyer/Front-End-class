// Keyboard support for the "are you sure?" dialog.
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ConfirmDialog from './ConfirmDialog'

// A button that opens the dialog, like the real pages do.
function Harness({ onConfirm = () => {} }: { onConfirm?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Delete deck</button>
      <ConfirmDialog
        open={open}
        title="Delete this deck?"
        message="This can't be undone."
        confirmLabel="Delete"
        onConfirm={onConfirm}
        onCancel={() => setOpen(false)}
      />
    </>
  )
}

describe('ConfirmDialog', () => {
  it('starts on Cancel and is described by its message', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete deck' }))
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription("This can't be undone.")
  })

  it('keeps Tab inside the dialog', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete deck' }))
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus()
    await userEvent.tab() // wraps around instead of leaving the dialog
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus()
  })

  it('closes on Escape and puts focus back on the button that opened it', async () => {
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Delete deck' })
    await userEvent.click(opener)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })
})
