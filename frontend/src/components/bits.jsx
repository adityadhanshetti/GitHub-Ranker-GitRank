import { Link } from 'react-router-dom';
import { CircleDot, GitCommitHorizontal, Hash, Gem, FolderGit2, GitPullRequest, GitPullRequestArrow, Flame, FlameKindling, CalendarCheck, Infinity as InfinityIcon, CalendarDays, Gauge, Globe, GitMerge, Plane, ArrowUpFromLine, Cog, Eye, MessagesSquare, ShieldCheck, Star, Sparkles, Rocket, Users, Megaphone, Bug, CircleCheckBig, Languages, Library, ClipboardList, Moon, Sunrise, Swords, Zap, Timer, TrendingUp, Medal, Trophy, Crown, Target, Mountain, Landmark, Award } from 'lucide-react';
import { Avatar } from './ui';
import { cn } from '../lib/utils';

const ICONS = { GitCommitHorizontal, Hash, Gem, FolderGit2, GitPullRequest, GitPullRequestArrow, Flame, FlameKindling, CalendarCheck, CalendarDays, Gauge, Globe, GitMerge, Plane, ArrowUpFromLine, Cog, Eye, MessagesSquare, ShieldCheck, Star, Sparkles, Rocket, Users, Megaphone, Bug, CircleCheckBig, Languages, Library, ClipboardList, Moon, Sunrise, Swords, Zap, Timer, TrendingUp, Medal, Trophy, Crown, Target, Mountain, Landmark, Award, Infinity: InfinityIcon };
export const BadgeIcon = ({ name, ...p }) => { const I = ICONS[name] || Award; return <I size={18} strokeWidth={1.5} {...p} />; };

export const EVENT_LABEL = { commit: 'Commits', pr_opened: 'Pull requests opened', pr_merged: 'Pull requests merged', pr_review: 'Reviews', issue_opened: 'Issues opened', issue_closed: 'Issues closed', repo_created: 'Repositories created', star_received: 'Stars received', external_contribution: 'External contributions' };
export const EVENT_ICON = { commit: GitCommitHorizontal, pr_opened: GitPullRequest, pr_merged: GitMerge, pr_review: MessagesSquare, issue_opened: CircleDot, issue_closed: CircleDot, repo_created: FolderGit2, star_received: Star, external_contribution: Globe, achievement: Award };

export const DevLink = ({ user, size = 32, sub, className }) => (
  <Link to={`/developer/${user.username}`} className={cn('group flex min-w-0 items-center gap-3', className)}>
    <Avatar src={user.avatar} name={user.name} size={size} />
    <span className="min-w-0 leading-tight"><span className="block truncate text-sm text-fg group-hover:underline">{user.name}</span><span className="block truncate font-mono text-xs text-muted">{sub || `@${user.username}`}</span></span>
  </Link>
);

export const Stat = ({ label, value, className }) => (
  <div className={cn('px-5 py-4', className)}><p className="text-[13px] text-muted">{label}</p><p className="num mt-1 text-2xl font-medium tracking-tight text-fg">{value}</p></div>
);
