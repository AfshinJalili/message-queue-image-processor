import sharp from 'sharp'
import { detectImageType } from './validation'

describe('detectImageType', () => {
  it('detects jpeg', async () => {
    const buf = await sharp({ create: { width: 4, height: 4, channels: 3, background: 'red' } })
      .jpeg()
      .toBuffer()
    expect(detectImageType(buf)).toBe('image/jpeg')
  })

  it('detects png', async () => {
    const buf = await sharp({ create: { width: 4, height: 4, channels: 3, background: 'red' } })
      .png()
      .toBuffer()
    expect(detectImageType(buf)).toBe('image/png')
  })

  it('detects webp', async () => {
    const buf = await sharp({ create: { width: 4, height: 4, channels: 3, background: 'red' } })
      .webp()
      .toBuffer()
    expect(detectImageType(buf)).toBe('image/webp')
  })

  it('rejects non-images regardless of extension claims', () => {
    expect(detectImageType(Buffer.from('#!/bin/sh\nrm -rf /'))).toBeNull()
    expect(detectImageType(Buffer.from('GIF89a...'))).toBeNull()
  })
})
