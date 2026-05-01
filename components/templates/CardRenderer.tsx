'use client';

import { CardData, CardType, ThemeId } from '@/lib/types';
import { CoverCard, ListCard, ContentCard, ComparisonCard, CTACard } from './warm-minimal';
import {
  CoverCard as DarkCoverCard,
  ListCard as DarkListCard,
  ContentCard as DarkContentCard,
  ComparisonCard as DarkComparisonCard,
  CTACard as DarkCTACard,
} from './dark-tech';
import {
  CoverCard as HandCoverCard,
  ListCard as HandListCard,
  ContentCard as HandContentCard,
  ComparisonCard as HandComparisonCard,
  CTACard as HandCTACard,
} from './hand-account';
import {
  CoverCard as IosCoverCard,
  ListCard as IosListCard,
  ContentCard as IosContentCard,
  ComparisonCard as IosComparisonCard,
  CTACard as IosCTACard,
} from './ios-note';
import {
  CoverCard as SolidCoverCard,
  ListCard as SolidListCard,
  ContentCard as SolidContentCard,
  ComparisonCard as SolidComparisonCard,
  CTACard as SolidCTACard,
} from './solid-clean';
import {
  CoverCard as TechCoverCard,
  ListCard as TechListCard,
  ContentCard as TechContentCard,
  ComparisonCard as TechComparisonCard,
  CTACard as TechCTACard,
} from './tech-guide';
import {
  CoverCard as LogicCoverCard,
  ListCard as LogicListCard,
  ContentCard as LogicContentCard,
  ComparisonCard as LogicComparisonCard,
  CTACard as LogicCTACard,
} from './logic-visual';
import {
  CoverCard as StudyCoverCard,
  ListCard as StudyListCard,
  ContentCard as StudyContentCard,
  ComparisonCard as StudyComparisonCard,
  CTACard as StudyCTACard,
} from './study-cover';
import {
  CoverCard as DataCoverCard,
  ListCard as DataListCard,
  ContentCard as DataContentCard,
  ComparisonCard as DataComparisonCard,
  CTACard as DataCTACard,
} from './data-compare';
import {
  CoverCard as CourseCoverCard,
  ListCard as CourseListCard,
  ContentCard as CourseContentCard,
  ComparisonCard as CourseComparisonCard,
  CTACard as CourseCTACard,
} from './course-table';
import {
  CoverCard as EfficientCoverCard,
  ListCard as EfficientListCard,
  ContentCard as EfficientContentCard,
  ComparisonCard as EfficientComparisonCard,
  CTACard as EfficientCTACard,
} from './efficient-learn';
import {
  CoverCard as MagazineCoverCard,
  ListCard as MagazineListCard,
  ContentCard as MagazineContentCard,
  ComparisonCard as MagazineComparisonCard,
  CTACard as MagazineCTACard,
} from './magazine-memo';
import {
  CoverCard as HandbookCoverCard,
  ListCard as HandbookListCard,
  ContentCard as HandbookContentCard,
  ComparisonCard as HandbookComparisonCard,
  CTACard as HandbookCTACard,
} from './study-handbook';
import {
  CoverCard as RBRankCoverCard,
  ListCard as RBRankListCard,
  ContentCard as RBRankContentCard,
  ComparisonCard as RBRankComparisonCard,
  CTACard as RBRankCTACard,
} from './red-black-rank';
import {
  CoverCard as GradientCoverCard,
  ListCard as GradientListCard,
  ContentCard as GradientContentCard,
  ComparisonCard as GradientComparisonCard,
  CTACard as GradientCTACard,
} from './gradient-punch';
import {
  CoverCard as ChecklistCoverCard,
  ListCard as ChecklistListCard,
  ContentCard as ChecklistContentCard,
  ComparisonCard as ChecklistComparisonCard,
  CTACard as ChecklistCTACard,
} from './checklist-planner';
import {
  CoverCard as NeonCoverCard,
  ListCard as NeonListCard,
  ContentCard as NeonContentCard,
  ComparisonCard as NeonComparisonCard,
  CTACard as NeonCTACard,
} from './neon-cyber';
import {
  CoverCard as PastelCoverCard,
  ListCard as PastelListCard,
  ContentCard as PastelContentCard,
  ComparisonCard as PastelComparisonCard,
  CTACard as PastelCTACard,
} from './pastel-soft';
import {
  CoverCard as BizCoverCard,
  ListCard as BizListCard,
  ContentCard as BizContentCard,
  ComparisonCard as BizComparisonCard,
  CTACard as BizCTACard,
} from './biz-report';
import {
  CoverCard as RetroCoverCard,
  ListCard as RetroListCard,
  ContentCard as RetroContentCard,
  ComparisonCard as RetroComparisonCard,
  CTACard as RetroCTACard,
} from './retro-film';
import {
  CoverCard as GlassCoverCard,
  ListCard as GlassListCard,
  ContentCard as GlassContentCard,
  ComparisonCard as GlassComparisonCard,
  CTACard as GlassCTACard,
} from './glass-morph';
import {
  CoverCard as AuroraCoverCard,
  ListCard as AuroraListCard,
  ContentCard as AuroraContentCard,
  ComparisonCard as AuroraComparisonCard,
  CTACard as AuroraCTACard,
} from './aurora-glow';
import {
  CoverCard as TermCoverCard,
  ListCard as TermListCard,
  ContentCard as TermContentCard,
  ComparisonCard as TermComparisonCard,
  CTACard as TermCTACard,
} from './terminal-code';
import {
  CoverCard as BlueprintCoverCard,
  ListCard as BlueprintListCard,
  ContentCard as BlueprintContentCard,
  ComparisonCard as BlueprintComparisonCard,
  CTACard as BlueprintCTACard,
} from './blueprint';
import {
  CoverCard as IsoCoverCard,
  ListCard as IsoListCard,
  ContentCard as IsoContentCard,
  ComparisonCard as IsoComparisonCard,
  CTACard as IsoCTACard,
} from './iso-3d';
import {
  CoverCard as MorandiCoverCard,
  ListCard as MorandiListCard,
  ContentCard as MorandiContentCard,
  ComparisonCard as MorandiComparisonCard,
  CTACard as MorandiCTACard,
} from './morandi-tone';
import {
  CoverCard as NewsCoverCard,
  ListCard as NewsListCard,
  ContentCard as NewsContentCard,
  ComparisonCard as NewsComparisonCard,
  CTACard as NewsCTACard,
} from './newspaper-ed';
import {
  CoverCard as InsCoverCard,
  ListCard as InsListCard,
  ContentCard as InsContentCard,
  ComparisonCard as InsComparisonCard,
  CTACard as InsCTACard,
} from './ins-clean';
import {
  CoverCard as TextbookCoverCard,
  ListCard as TextbookListCard,
  ContentCard as TextbookContentCard,
  ComparisonCard as TextbookComparisonCard,
  CTACard as TextbookCTACard,
} from './textbook';
import {
  CoverCard as StickyCoverCard,
  ListCard as StickyListCard,
  ContentCard as StickyContentCard,
  ComparisonCard as StickyComparisonCard,
  CTACard as StickyCTACard,
} from './sticky-memo';
import {
  CoverCard as PopCoverCard,
  ListCard as PopListCard,
  ContentCard as PopContentCard,
  ComparisonCard as PopComparisonCard,
  CTACard as PopCTACard,
} from './pop-bold';
import {
  CoverCard as StickerCoverCard,
  ListCard as StickerListCard,
  ContentCard as StickerContentCard,
  ComparisonCard as StickerComparisonCard,
  CTACard as StickerCTACard,
} from './sticker-fun';
import {
  CoverCard as PolaroidCoverCard,
  ListCard as PolaroidListCard,
  ContentCard as PolaroidContentCard,
  ComparisonCard as PolaroidComparisonCard,
  CTACard as PolaroidCTACard,
} from './polaroid-col';
import {
  CoverCard as ChalkCoverCard,
  ListCard as ChalkListCard,
  ContentCard as ChalkContentCard,
  ComparisonCard as ChalkComparisonCard,
  CTACard as ChalkCTACard,
} from './chalk-board';
import {
  CoverCard as InkCoverCard,
  ListCard as InkListCard,
  ContentCard as InkContentCard,
  ComparisonCard as InkComparisonCard,
  CTACard as InkCTACard,
} from './ink-wash';
import {
  CoverCard as KraftCoverCard,
  ListCard as KraftListCard,
  ContentCard as KraftContentCard,
  ComparisonCard as KraftComparisonCard,
  CTACard as KraftCTACard,
} from './kraft-paper';
import {
  CoverCard as NotionCoverCard,
  ListCard as NotionListCard,
  ContentCard as NotionContentCard,
  ComparisonCard as NotionComparisonCard,
  CTACard as NotionCTACard,
} from './notion-style';
import {
  CoverCard as MindMapCoverCard,
  ListCard as MindMapListCard,
  ContentCard as MindMapContentCard,
  ComparisonCard as MindMapComparisonCard,
  CTACard as MindMapCTACard,
} from './mind-map';
import {
  CoverCard as InfographicCoverCard,
  ListCard as InfographicListCard,
  ContentCard as InfographicContentCard,
  ComparisonCard as InfographicComparisonCard,
  CTACard as InfographicCTACard,
} from './infographic';
import {
  CoverCard as AIFlowCoverCard,
  ListCard as AIFlowListCard,
  ContentCard as AIFlowContentCard,
  ComparisonCard as AIFlowComparisonCard,
  CTACard as AIFlowCTACard,
} from './ai-flow';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CardComponent = React.ComponentType<{ data: any }>;

const THEME_COMPONENTS: Record<ThemeId, Record<CardType, CardComponent>> = {
  'warm-minimal': {
    cover: CoverCard,
    list: ListCard,
    content: ContentCard,
    comparison: ComparisonCard,
    cta: CTACard,
  },
  'dark-tech': {
    cover: DarkCoverCard,
    list: DarkListCard,
    content: DarkContentCard,
    comparison: DarkComparisonCard,
    cta: DarkCTACard,
  },
  'hand-account': {
    cover: HandCoverCard,
    list: HandListCard,
    content: HandContentCard,
    comparison: HandComparisonCard,
    cta: HandCTACard,
  },
  'ios-note': {
    cover: IosCoverCard,
    list: IosListCard,
    content: IosContentCard,
    comparison: IosComparisonCard,
    cta: IosCTACard,
  },
  'solid-clean': {
    cover: SolidCoverCard,
    list: SolidListCard,
    content: SolidContentCard,
    comparison: SolidComparisonCard,
    cta: SolidCTACard,
  },
  'tech-guide': {
    cover: TechCoverCard,
    list: TechListCard,
    content: TechContentCard,
    comparison: TechComparisonCard,
    cta: TechCTACard,
  },
  'logic-visual': {
    cover: LogicCoverCard,
    list: LogicListCard,
    content: LogicContentCard,
    comparison: LogicComparisonCard,
    cta: LogicCTACard,
  },
  'study-cover': {
    cover: StudyCoverCard,
    list: StudyListCard,
    content: StudyContentCard,
    comparison: StudyComparisonCard,
    cta: StudyCTACard,
  },
  'data-compare': {
    cover: DataCoverCard,
    list: DataListCard,
    content: DataContentCard,
    comparison: DataComparisonCard,
    cta: DataCTACard,
  },
  'course-table': {
    cover: CourseCoverCard,
    list: CourseListCard,
    content: CourseContentCard,
    comparison: CourseComparisonCard,
    cta: CourseCTACard,
  },
  'efficient-learn': {
    cover: EfficientCoverCard,
    list: EfficientListCard,
    content: EfficientContentCard,
    comparison: EfficientComparisonCard,
    cta: EfficientCTACard,
  },
  'magazine-memo': {
    cover: MagazineCoverCard,
    list: MagazineListCard,
    content: MagazineContentCard,
    comparison: MagazineComparisonCard,
    cta: MagazineCTACard,
  },
  'study-handbook': {
    cover: HandbookCoverCard,
    list: HandbookListCard,
    content: HandbookContentCard,
    comparison: HandbookComparisonCard,
    cta: HandbookCTACard,
  },
  'red-black-rank': {
    cover: RBRankCoverCard,
    list: RBRankListCard,
    content: RBRankContentCard,
    comparison: RBRankComparisonCard,
    cta: RBRankCTACard,
  },
  'gradient-punch': {
    cover: GradientCoverCard,
    list: GradientListCard,
    content: GradientContentCard,
    comparison: GradientComparisonCard,
    cta: GradientCTACard,
  },
  'checklist-planner': {
    cover: ChecklistCoverCard,
    list: ChecklistListCard,
    content: ChecklistContentCard,
    comparison: ChecklistComparisonCard,
    cta: ChecklistCTACard,
  },
  'neon-cyber': {
    cover: NeonCoverCard,
    list: NeonListCard,
    content: NeonContentCard,
    comparison: NeonComparisonCard,
    cta: NeonCTACard,
  },
  'pastel-soft': {
    cover: PastelCoverCard,
    list: PastelListCard,
    content: PastelContentCard,
    comparison: PastelComparisonCard,
    cta: PastelCTACard,
  },
  'biz-report': {
    cover: BizCoverCard,
    list: BizListCard,
    content: BizContentCard,
    comparison: BizComparisonCard,
    cta: BizCTACard,
  },
  'retro-film': {
    cover: RetroCoverCard,
    list: RetroListCard,
    content: RetroContentCard,
    comparison: RetroComparisonCard,
    cta: RetroCTACard,
  },
  'glass-morph': {
    cover: GlassCoverCard,
    list: GlassListCard,
    content: GlassContentCard,
    comparison: GlassComparisonCard,
    cta: GlassCTACard,
  },
  'aurora-glow': {
    cover: AuroraCoverCard,
    list: AuroraListCard,
    content: AuroraContentCard,
    comparison: AuroraComparisonCard,
    cta: AuroraCTACard,
  },
  'terminal-code': {
    cover: TermCoverCard,
    list: TermListCard,
    content: TermContentCard,
    comparison: TermComparisonCard,
    cta: TermCTACard,
  },
  'blueprint': {
    cover: BlueprintCoverCard,
    list: BlueprintListCard,
    content: BlueprintContentCard,
    comparison: BlueprintComparisonCard,
    cta: BlueprintCTACard,
  },
  'iso-3d': {
    cover: IsoCoverCard,
    list: IsoListCard,
    content: IsoContentCard,
    comparison: IsoComparisonCard,
    cta: IsoCTACard,
  },
  'morandi-tone': {
    cover: MorandiCoverCard,
    list: MorandiListCard,
    content: MorandiContentCard,
    comparison: MorandiComparisonCard,
    cta: MorandiCTACard,
  },
  'newspaper-ed': {
    cover: NewsCoverCard,
    list: NewsListCard,
    content: NewsContentCard,
    comparison: NewsComparisonCard,
    cta: NewsCTACard,
  },
  'ins-clean': {
    cover: InsCoverCard,
    list: InsListCard,
    content: InsContentCard,
    comparison: InsComparisonCard,
    cta: InsCTACard,
  },
  'textbook': {
    cover: TextbookCoverCard,
    list: TextbookListCard,
    content: TextbookContentCard,
    comparison: TextbookComparisonCard,
    cta: TextbookCTACard,
  },
  'sticky-memo': {
    cover: StickyCoverCard,
    list: StickyListCard,
    content: StickyContentCard,
    comparison: StickyComparisonCard,
    cta: StickyCTACard,
  },
  'pop-bold': {
    cover: PopCoverCard,
    list: PopListCard,
    content: PopContentCard,
    comparison: PopComparisonCard,
    cta: PopCTACard,
  },
  'sticker-fun': {
    cover: StickerCoverCard,
    list: StickerListCard,
    content: StickerContentCard,
    comparison: StickerComparisonCard,
    cta: StickerCTACard,
  },
  'polaroid-col': {
    cover: PolaroidCoverCard,
    list: PolaroidListCard,
    content: PolaroidContentCard,
    comparison: PolaroidComparisonCard,
    cta: PolaroidCTACard,
  },
  'chalk-board': {
    cover: ChalkCoverCard,
    list: ChalkListCard,
    content: ChalkContentCard,
    comparison: ChalkComparisonCard,
    cta: ChalkCTACard,
  },
  'ink-wash': {
    cover: InkCoverCard,
    list: InkListCard,
    content: InkContentCard,
    comparison: InkComparisonCard,
    cta: InkCTACard,
  },
  'kraft-paper': {
    cover: KraftCoverCard,
    list: KraftListCard,
    content: KraftContentCard,
    comparison: KraftComparisonCard,
    cta: KraftCTACard,
  },
  'notion-style': {
    cover: NotionCoverCard,
    list: NotionListCard,
    content: NotionContentCard,
    comparison: NotionComparisonCard,
    cta: NotionCTACard,
  },
  'mind-map': {
    cover: MindMapCoverCard,
    list: MindMapListCard,
    content: MindMapContentCard,
    comparison: MindMapComparisonCard,
    cta: MindMapCTACard,
  },
  'infographic': {
    cover: InfographicCoverCard,
    list: InfographicListCard,
    content: InfographicContentCard,
    comparison: InfographicComparisonCard,
    cta: InfographicCTACard,
  },
  'ai-flow': {
    cover: AIFlowCoverCard,
    list: AIFlowListCard,
    content: AIFlowContentCard,
    comparison: AIFlowComparisonCard,
    cta: AIFlowCTACard,
  },
};

export default function CardRenderer({ card, theme }: { card: CardData; theme: ThemeId }) {
  const components = THEME_COMPONENTS[theme];
  const Component = components[card.type];

  if (!Component) {
    return (
      <div style={{
        width: 1080, height: 1440, background: '#f5f5f5',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 36, color: '#999',
      }}>
        未知卡片类型: {card.type}
      </div>
    );
  }

  return <Component data={card.data} />;
}
