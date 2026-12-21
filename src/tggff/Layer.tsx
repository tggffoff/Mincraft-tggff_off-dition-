import './theme.css'
import classNames from 'classnames'
import background from '../../assets/tggff/background.jpg'

/** Plein écran, en pixels réels : annule la mise à l'échelle de #ui-root */
export default ({ children, className }: { children: React.ReactNode, className?: string }) => {
  const style = className?.includes('tg-bg') ? { backgroundImage: `url(${background})` } : undefined
  return <div className={classNames('tg-layer', className)} style={style}>{children}</div>
}
