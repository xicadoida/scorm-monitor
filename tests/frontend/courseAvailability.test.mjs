import test from 'node:test'
import assert from 'node:assert/strict'
import { canExecuteCourse, isCatalogCourseVisible } from '../../src/utils/courseAvailability.js'

test('payloads legados conservam a execução sem campos editoriais novos', () => {
  assert.equal(canExecuteCourse({ course_code: 'legacy', scorm_path: '/fixture/index.html' }), true)
  assert.equal(isCatalogCourseVisible({ course_code: 'legacy' }), true)
})

test('publicado executável permite acesso, inclusive quando oculto do catálogo', () => {
  const course = { publication_state: 'published', executable: true, catalog_visible: false }
  assert.equal(canExecuteCourse(course), true)
  assert.equal(isCatalogCourseVisible(course), false)
})

test('planejado nunca executa, mesmo com caminho ou flag contraditória', () => {
  for (const executable of [undefined, false, true]) {
    assert.equal(canExecuteCourse({ publication_state: 'planned', executable, scorm_path: '/fixture/index.html' }), false)
  }
  assert.equal(isCatalogCourseVisible({ publication_state: 'planned', catalog_visible: true }), true)
})

test('negativa explícita de execução prevalece sobre estado publicado', () => {
  assert.equal(canExecuteCourse({ publication_state: 'published', executable: false }), false)
  assert.equal(canExecuteCourse({ executable: false }), false)
})

test('estados ou permissões inválidos não autorizam execução', () => {
  for (const publication_state of ['draft', '', null, true]) {
    assert.equal(canExecuteCourse({ publication_state, executable: true }), false)
  }
  for (const executable of ['true', 1, null]) {
    assert.equal(canExecuteCourse({ publication_state: 'published', executable }), false)
  }
})

test('ausência de curso e arquivamento impedem execução e descoberta', () => {
  for (const course of [null, undefined, { active: false, publication_state: 'published', executable: true }]) {
    assert.equal(canExecuteCourse(course), false)
    assert.equal(isCatalogCourseVisible(course), false)
  }
})
