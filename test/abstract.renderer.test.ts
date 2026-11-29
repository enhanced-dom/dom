/* global expect, test, describe */
import '@testing-library/jest-dom'
import { STYLESHEET_ATTRIBUTE_NAME } from '@enhanced-dom/css'

import { AbstractDomDiff, SECTION_ID, type IAbstractNode, AbstractDomOperationType, IAbstractElement } from '../src'

describe('abstract dom diff', () => {
  test('non-element vs element', () => {
    const ast1 = {
      content: 'aaa',
    }

    const ast2 = {
      tag: 'div',
    }

    const diff = new AbstractDomDiff()
    let result = diff.diff(ast1, null)
    expect(result.length).toEqual(1)
    expect(result[0]).toEqual({ path: '', type: AbstractDomOperationType.ADD, data: ast1 })

    result = diff.diff(ast2, ast1)
    expect(result.length).toEqual(1)
    expect(result[0]).toEqual({ path: '', type: AbstractDomOperationType.REPLACE, data: ast2 })

    result = diff.diff(ast1, ast2)
    expect(result.length).toEqual(1)
    expect(result[0]).toEqual({ path: '', type: AbstractDomOperationType.REPLACE, data: ast1 })

    result = diff.diff(null, ast1)
    expect(result.length).toEqual(1)
    expect(result[0]).toEqual({ path: '', type: AbstractDomOperationType.REMOVE })
  })

  test('non-matching elements', () => {
    const ast1 = {
      tag: 'span',
      attributes: {
        [SECTION_ID]: 'aaa',
      },
    }

    const ast2 = {
      tag: 'div',
      attributes: {
        [SECTION_ID]: 'aaa',
      },
    }

    const diff = new AbstractDomDiff()
    const result = diff.diff(ast2, ast1)
    expect(result.length).toEqual(1)
    expect(result[0]).toEqual({ path: '', type: AbstractDomOperationType.REPLACE, data: ast2 })
  })

  test('identical elements', () => {
    const ast1 = {
      tag: 'span',
      attributes: {
        [SECTION_ID]: 'aaa',
      },
    }

    const ast2 = {
      content: 'aa',
    }

    const diff = new AbstractDomDiff()
    let result = diff.diff(ast1, ast1)
    expect(result.length).toEqual(0)

    result = diff.diff(ast2, ast2)
    expect(result.length).toEqual(0)
  })

  test('matching elements - no children', () => {
    const ast1 = {
      tag: 'span',
      attributes: {
        [SECTION_ID]: 'aaa',
        toRemove: 1,
        toModify: 2,
        toIgnore: 3,
      },
    }

    const ast2 = {
      tag: 'span',
      attributes: {
        [SECTION_ID]: 'aaa',
        toModify: 5,
        toIgnore: 3,
        toAdd: 4,
      },
    }

    const diff = new AbstractDomDiff()
    const result = diff.diff(ast2, ast1)
    expect(result.length).toEqual(3)
    expect(result.find((r) => r.path === '.toModify')).toEqual({ path: '.toModify', type: AbstractDomOperationType.MODIFY, data: 5 })
    expect(result.find((r) => r.path === '.toAdd')).toEqual({ path: '.toAdd', type: AbstractDomOperationType.MODIFY, data: 4 })
    expect(result.find((r) => r.path === '.toRemove')).toEqual({ path: '.toRemove', type: AbstractDomOperationType.MODIFY, data: null })
  })

  test('matching elements - with children', () => {
    const ast1: IAbstractNode = {
      tag: 'span',
      children: [
        {
          tag: 'div',
        },
        {
          tag: 'span',
          attributes: {
            width: 3,
          },
        },
        {
          tag: 'slot',
          attributes: {
            name: 'aaa',
          },
        },
        {
          content: 3,
        },
      ],
    }

    const ast2: IAbstractNode = {
      tag: 'span',
      children: [
        {
          content: 'AA',
        },
        {
          tag: 'span',
          attributes: {
            width: 20,
          },
        },
        {
          tag: 'div',
          attributes: {
            height: 5,
          },
        },
        {
          tag: 'div',
        },
        {
          tag: 'slot',
          attributes: {
            name: 'aaa',
            color: 'blue',
          },
        },
      ],
    }

    const diff = new AbstractDomDiff()
    const result = diff.diff(ast2, ast1)
    expect(result.length).toEqual(7)
    expect(result[0]).toEqual({ path: '/children#0.height', type: AbstractDomOperationType.MODIFY, data: 5 })
    expect(result[1]).toEqual({ path: '/children#1.width', type: AbstractDomOperationType.MODIFY, data: 20 })
    expect(result[2]).toEqual({ path: '/children#2.color', type: AbstractDomOperationType.MODIFY, data: 'blue' })
    expect(result[3]).toEqual({ path: '/children#3', type: AbstractDomOperationType.REMOVE })
    expect(result[4]).toEqual({ path: '/children#0', type: AbstractDomOperationType.INSERT, data: ast2.children?.[3] })
    expect(result[5]).toEqual({ path: '/children#0', type: AbstractDomOperationType.INSERT, data: ast2.children?.[0] })
    expect(result[6]).toEqual({ path: '/children#3', type: AbstractDomOperationType.MOVE, data: 1 })
  })

  test('matching elements - null children', () => {
    const ast1: IAbstractNode = {
      tag: 'span',
      children: [
        {
          content: 3,
        },
      ],
    }

    const ast2: IAbstractNode = {
      tag: 'span',
      children: [],
    }

    const ast3: IAbstractNode = {
      tag: 'span',
      children: [null, null],
    }

    const diff = new AbstractDomDiff()
    let result = diff.diff(ast2, ast1)
    expect(result.length).toEqual(1)
    expect(result[0]).toEqual({ path: '/children', type: AbstractDomOperationType.REMOVE })

    result = diff.diff(ast3, ast1)
    expect(result.length).toEqual(1)
    expect(result[0]).toEqual({ path: '/children', type: AbstractDomOperationType.REMOVE })
  })

  test('matching elements - with event handlers', () => {
    const sameEventHandler = () => 2
    const ast1 = {
      tag: 'span',
      eventListeners: { click: () => 1, lala: () => 1 } as NonNullable<IAbstractElement['eventListeners']>,
      children: [
        {
          tag: 'span',
          attributes: {
            width: 3,
          },
          eventListeners: { click: sameEventHandler } as NonNullable<IAbstractElement['eventListeners']>,
        },
        {
          tag: 'div',
        },
      ],
    }

    const ast2 = {
      tag: 'span',
      eventListeners: { lala: () => 1 } as NonNullable<IAbstractElement['eventListeners']>,
      children: [
        {
          tag: 'span',
          attributes: {
            width: 3,
          },
          eventListeners: { click: sameEventHandler, lala: () => 4 } as NonNullable<IAbstractElement['eventListeners']>,
        },
        {
          tag: 'div',
          eventListeners: { click: () => 3 } as NonNullable<IAbstractElement['eventListeners']>,
        },
      ],
    }

    const diff = new AbstractDomDiff()
    const result = diff.diff(ast2, ast1)
    expect(result.length).toEqual(5)
    expect(result[0]).toEqual({
      path: '',
      type: AbstractDomOperationType.UNREGISTER_LISTENER,
      data: { eventName: 'lala', listener: ast1.eventListeners['lala'] },
    })
    expect(result[1]).toEqual({
      path: '',
      type: AbstractDomOperationType.REGISTER_LISTERNER,
      data: { eventName: 'lala', listener: ast2.eventListeners['lala'] },
    })
    expect(result[2]).toEqual({
      path: '',
      type: AbstractDomOperationType.UNREGISTER_LISTENER,
      data: { eventName: 'click', listener: ast1.eventListeners['click'] },
    })
    expect(result[3]).toEqual({
      path: '/children#0',
      type: AbstractDomOperationType.REGISTER_LISTERNER,
      data: { eventName: 'lala', listener: ast2.children![0]!.eventListeners!['lala'] },
    })
    expect(result[4]).toEqual({
      path: '/children#1',
      type: AbstractDomOperationType.REGISTER_LISTERNER,
      data: { eventName: 'click', listener: ast2.children![1]!.eventListeners!['click'] },
    })
  })

  test('unkeyed same-tag siblings are paired in order', () => {
    const ast = (a: string, b: string): IAbstractNode => ({
      tag: 'div',
      children: [
        { tag: 'span', attributes: { id: a } },
        { tag: 'span', attributes: { id: b } },
      ],
    })

    const result = new AbstractDomDiff().diff(ast('c', 'd'), ast('a', 'b'))
    expect(result).toEqual([
      { path: '/children#0.id', type: AbstractDomOperationType.MODIFY, data: 'c' },
      { path: '/children#1.id', type: AbstractDomOperationType.MODIFY, data: 'd' },
    ])
  })

  /* eslint-disable @typescript-eslint/naming-convention */
  describe('_key attribute mapping', () => {
    test('default tag bakes _key into SECTION_ID attribute', () => {
      const ast: IAbstractNode = { tag: 'div', _key: 'aaa' }

      const diff = new AbstractDomDiff()
      const result = diff.diff(ast, null)
      expect(result[0]).toEqual({
        path: '',
        type: AbstractDomOperationType.ADD,
        data: { tag: 'div', _key: 'aaa', attributes: { [SECTION_ID]: 'aaa' } },
      })
    })

    test('slot tag bakes _key into name attribute', () => {
      const ast: IAbstractNode = { tag: 'slot', _key: 'aaa' }

      const diff = new AbstractDomDiff()
      const result = diff.diff(ast, null)
      expect(result[0]).toEqual({
        path: '',
        type: AbstractDomOperationType.ADD,
        data: { tag: 'slot', _key: 'aaa', attributes: { name: 'aaa' } },
      })
    })

    test('style tag bakes _key into stylesheet attribute', () => {
      const ast: IAbstractNode = { tag: 'style', _key: 'aaa' }

      const diff = new AbstractDomDiff()
      const result = diff.diff(ast, null)
      expect(result[0]).toEqual({
        path: '',
        type: AbstractDomOperationType.ADD,
        data: { tag: 'style', _key: 'aaa', attributes: { [STYLESHEET_ATTRIBUTE_NAME]: 'aaa' } },
      })
    })

    test('matches node carrying the natural attribute to one carrying the equivalent _key, per tag', () => {
      const diff = new AbstractDomDiff()

      const divByAttribute: IAbstractNode = { tag: 'div', attributes: { [SECTION_ID]: 'aaa' } }
      const divByKey: IAbstractNode = { tag: 'div', _key: 'aaa' }
      expect(AbstractDomDiff.areMatching(divByAttribute, divByKey)).toBe(true)

      const slotByAttribute: IAbstractNode = { tag: 'slot', attributes: { name: 'aaa' } }
      const slotByKey: IAbstractNode = { tag: 'slot', _key: 'aaa' }
      expect(AbstractDomDiff.areMatching(slotByAttribute, slotByKey)).toBe(true)

      const styleByAttribute: IAbstractNode = { tag: 'style', attributes: { [STYLESHEET_ATTRIBUTE_NAME]: 'aaa' } }
      const styleByKey: IAbstractNode = { tag: 'style', _key: 'aaa' }
      expect(AbstractDomDiff.areMatching(styleByAttribute, styleByKey)).toBe(true)

      expect(diff.diff(divByKey, divByAttribute).length).toEqual(0)
    })
  })
  /* eslint-enable @typescript-eslint/naming-convention */
})
