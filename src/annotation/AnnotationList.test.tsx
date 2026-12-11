import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Annotation } from '../types'
import { AnnotationList } from './AnnotationList'

const annotations: Annotation[] = [
  { id: 'a', label: 'Car', color: '#3b82f6', x: 0, y: 0, width: 0.5, height: 0.25 },
  { id: 'b', label: 'Tree', color: '#f97316', x: 0.5, y: 0.5, width: 0.1, height: 0.1 },
]

function renderList(overrides: Partial<Parameters<typeof AnnotationList>[0]> = {}) {
  const props = {
    annotations,
    selectedId: null,
    imageSize: { width: 1000, height: 800 },
    onSelect: vi.fn(),
    onRename: vi.fn(),
    onDelete: vi.fn(),
    onClearAll: vi.fn(),
    ...overrides,
  }
  render(<AnnotationList {...props} />)
  return props
}

describe('AnnotationList', () => {
  it('shows a hint when there are no annotations', () => {
    renderList({ annotations: [] })
    expect(screen.getByText(/draw your first box/i)).toBeInTheDocument()
  })

  it('lists each box with its size in image pixels', () => {
    renderList()
    expect(screen.getByDisplayValue('Car')).toBeInTheDocument()
    expect(screen.getByText('500 × 200 px')).toBeInTheDocument()
  })

  it('renames a box', () => {
    const props = renderList()
    fireEvent.change(screen.getByDisplayValue('Car'), { target: { value: 'Truck' } })
    expect(props.onRename).toHaveBeenCalledWith('a', 'Truck')
  })

  it('deletes a box without selecting it', async () => {
    const props = renderList()
    await userEvent.click(screen.getByRole('button', { name: 'Delete Tree' }))

    expect(props.onDelete).toHaveBeenCalledWith('b')
    expect(props.onSelect).not.toHaveBeenCalled()
  })

  it('selects a box when its row is clicked', async () => {
    const props = renderList()
    await userEvent.click(screen.getByText('500 × 200 px'))
    expect(props.onSelect).toHaveBeenCalledWith('a')
  })
})
