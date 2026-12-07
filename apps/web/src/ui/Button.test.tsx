import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('tampil dengan tipe button bawaan', () => {
    render(<Button>Simpan</Button>);
    expect(screen.getByRole('button', { name: 'Simpan' })).toHaveAttribute('type', 'button');
  });

  it('className dari pemanggil menang atas kelas bawaan yang bertentangan', () => {
    render(<Button className="h-20">Besar</Button>);
    const cls = screen.getByRole('button').className;
    expect(cls).toContain('h-20');
    expect(cls).not.toMatch(/(^| )h-btn( |$)/);
  });

  it('varian danger memakai token danger', () => {
    render(<Button tone="danger">Hapus</Button>);
    expect(screen.getByRole('button').className).toContain('bg-danger');
  });
});
