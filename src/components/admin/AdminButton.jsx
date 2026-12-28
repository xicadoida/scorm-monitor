// Botão do modo admin. Só o desenho: o comportamento vem das propriedades do <button>.

/**
 * @param {object} props
 * @param {'primary'|'accent'|'secondary'} [props.variant] azul, vermelho ou branco com borda
 * As demais propriedades vão para o <button>; `type` nasce `button`.
 */
function AdminButton({ variant = 'primary', type = 'button', className = '', ...props }) {
  return <button type={type} className={`adm-btn adm-btn--${variant} ${className}`.trim()} {...props} />
}

export default AdminButton
