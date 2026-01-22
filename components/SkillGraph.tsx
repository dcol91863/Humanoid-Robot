
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { SkillStack, Skill, SkillCategory, D3Node, D3Link } from '../types';

interface SkillGraphProps {
  stack: SkillStack;
  onSkillSelect: (skill: Skill) => void;
  selectedSkillId?: string;
}

const CATEGORY_COLORS: Record<SkillCategory, string> = {
  [SkillCategory.FOUNDATION]: '#64748b', // slate
  [SkillCategory.LOCOMOTION]: '#3b82f6', // blue
  [SkillCategory.MANIPULATION]: '#8b5cf6', // violet
  [SkillCategory.PERCEPTION]: '#10b981', // emerald
  [SkillCategory.COGNITION]: '#f59e0b', // amber
  [SkillCategory.INTERACTION]: '#ec4899', // pink
};

const SkillGraph: React.FC<SkillGraphProps> = ({ stack, onSkillSelect, selectedSkillId }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !stack.skills.length) return;

    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const g = svg.append('g');

    // Zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Prepare data
    const nodes: D3Node[] = stack.skills.map(s => ({
      id: s.id,
      name: s.name,
      category: s.category,
      status: s.status,
    }));

    const links: D3Link[] = [];
    stack.skills.forEach(skill => {
      skill.prerequisites.forEach(preId => {
        if (stack.skills.some(s => s.id === preId)) {
          links.push({
            source: preId,
            target: skill.id
          });
        }
      });
    });

    const simulation = d3.forceSimulation<D3Node>(nodes)
      .force('link', d3.forceLink<D3Node, D3Link>(links).id(d => d.id).distance(150))
      .force('charge', d3.forceManyBody().strength(-800))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('x', d3.forceX(width / 2).strength(0.1))
      .force('y', d3.forceY(height / 2).strength(0.1));

    // Arrow markers
    svg.append('defs').append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 28)
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('xoverflow', 'visible')
      .append('svg:path')
      .attr('d', 'M 0,-5 L 10 ,0 L 0,5')
      .attr('fill', '#334155')
      .style('stroke', 'none');

    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', '#334155')
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', 2)
      .attr('marker-end', 'url(#arrowhead)');

    const node = g.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('cursor', 'pointer')
      .on('click', (event, d) => {
        const skill = stack.skills.find(s => s.id === d.id);
        if (skill) onSkillSelect(skill);
      })
      .call(d3.drag<any, any>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended) as any);

    // Node circles
    node.append('circle')
      .attr('r', 18)
      .attr('fill', d => CATEGORY_COLORS[d.category])
      .attr('stroke', d => d.id === selectedSkillId ? '#fff' : '#0f172a')
      .attr('stroke-width', d => d.id === selectedSkillId ? 3 : 2)
      .attr('class', d => d.id === selectedSkillId ? 'glow-cyan' : '');

    // Node labels
    node.append('text')
      .text(d => d.name)
      .attr('x', 24)
      .attr('y', 4)
      .attr('fill', '#cbd5e1')
      .attr('font-size', '12px')
      .attr('font-weight', '500')
      .style('pointer-events', 'none')
      .attr('font-family', 'Inter, sans-serif');

    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as any).x)
        .attr('y1', d => (d.source as any).y)
        .attr('x2', d => (d.target as any).x)
        .attr('y2', d => (d.target as any).y);

      node
        .attr('transform', d => `translate(${d.x},${d.y})`);
    });

    function dragstarted(event: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: any) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: any) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    // Initial positioning
    svg.call(zoom.transform, d3.zoomIdentity.translate(0, 0).scale(0.8));

  }, [stack, selectedSkillId, onSkillSelect]);

  return (
    <div className="w-full h-full relative bg-slate-950 overflow-hidden">
      <svg ref={svgRef} className="w-full h-full" />
      <div className="absolute bottom-4 left-4 flex gap-4 text-xs">
        {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
          <div key={cat} className="flex items-center gap-1.5 bg-slate-900/80 px-2 py-1 rounded border border-slate-800">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}></div>
            <span className="text-slate-300 font-medium">{cat}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SkillGraph;
