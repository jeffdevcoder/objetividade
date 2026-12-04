import { userAvatarSrc } from '../avatars'

export default function Avatar({ user, className }) {
    if (user?.avatar && userAvatarSrc(user)) {
        return <img className={`${className} is-photo`} src={userAvatarSrc(user)} alt="" draggable="false" />
    }
    return (
        <span className={className} aria-hidden="true">
            {user?.name?.charAt(0).toUpperCase()}
        </span>
    )
}
