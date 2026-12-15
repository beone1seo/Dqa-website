import { Link } from 'react-router-dom';

import { fullTime, relativeTime } from '../../components/notifications/notificationFormat.js';
import { Icon } from '../../design-system/Icon.jsx';
import { destinationPath } from '../../routes/notificationDestinations.js';

/** Parts shared by the customer's requests and contact conversations. */

/** Date, time and place of an appointment, with the Google Maps link when the team added one. */
export function AppointmentCard({ appointment, title = 'موعدك مع مكتب دقة' }) {
  if (!appointment) return null;
  return (
    <div className="req-appointment">
      <p className="req-appointment__title">
        <Icon name="event_available" size={20} />
        {title}
      </p>
      <dl>
        <div>
          <dt>التاريخ</dt>
          <dd>{appointment.dateLabel}</dd>
        </div>
        <div>
          <dt>الوقت</dt>
          <dd>{appointment.timeLabel}</dd>
        </div>
        <div>
          <dt>المكان</dt>
          <dd>{appointment.location}</dd>
        </div>
      </dl>
      {appointment.mapUrl ? (
        <a title="فتح موقع الموعد على الخريطة في نافذة جديدة" className="mydocs-btn mydocs-btn--outline" href={appointment.mapUrl} target="_blank" rel="noopener noreferrer">
          <Icon name="map" size={18} />
          <span>عرض الموقع على الخريطة</span>
        </a>
      ) : null}
    </div>
  );
}

/** One message; a team message can carry an appointment and a button to the place the team chose. */
export function ThreadMessage({ message, children }) {
  const team = message.author !== 'customer';
  const { destination, appointment } = message;
  return (
    <li className={`msg-bubble${team ? ' is-team' : ''}`}>
      <div className="msg-bubble__head">
        <Icon name={team ? 'support_agent' : 'person'} size={18} />
        <strong>{team ? 'فريق دقة' : 'أنت'}</strong>
        <time dateTime={message.createdAt} title={fullTime(message.createdAt)}>
          {relativeTime(message.createdAt)}
        </time>
      </div>
      <p className="msg-bubble__body">{message.body}</p>
      <AppointmentCard appointment={appointment} title="تفاصيل الموعد" />
      {children}
      {destination && destination.appOnly ? (
        <p className="msg-bubble__note">
          <Icon name="info" size={18} />
          {destination.label}: متاح من تطبيق دقة على الموبايل.
        </p>
      ) : null}
      {destination && !destination.appOnly ? (
        <Link title={`الانتقال إلى ${destination.label}`} to={destinationPath(destination)} className="mydocs-btn mydocs-btn--primary msg-bubble__action">
          <span>{destination.label}</span>
          <Icon name="arrow_back" size={18} />
        </Link>
      ) : null}
    </li>
  );
}

const TONES = {
  submitted: 'orange',
  new: 'orange',
  info_required: 'orange',
  offer_sent: 'orange',
  reviewed: 'green',
  replied: 'green',
  accepted: 'green',
  completed: 'green',
  rejected: 'muted',
};

/** Status of a request or a conversation (the label always comes from the backend). */
export const StatusChip = ({ status, label }) => <span className={`req-status req-status--${TONES[status] ?? 'navy'}`}>{label}</span>;
