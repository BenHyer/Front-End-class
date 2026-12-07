import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import JoinGamePage from './JoinGamePage'
import { fakeGame, renderRoutes, withGame } from '../test/utils'

describe('JoinGamePage', () => {
  it('fills in the room code from a QR link (?code=)', () => {
    renderRoutes([{ path: '/game', element: withGame(fakeGame(), <JoinGamePage />) }], '/game?code=wxyz')
    expect(screen.getByLabelText('Room code')).toHaveValue('WXYZ')
  })
})
