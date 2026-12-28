import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';

export interface DiagramNodeSpec {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface DiagramEdgeSpec {
  from: string;
  to: string;
  label?: string;
}

export interface DiagramSpecData {
  title?: string;
  layout?: string;
  nodes: DiagramNodeSpec[];
  edges?: DiagramEdgeSpec[];
}

interface Props {
  diagram: DiagramSpecData;
}

const NODE_W = 148;
const NODE_H = 48;

export const DiagramRenderer: React.FC<Props> = ({ diagram }) => {
  const nodes = Array.isArray(diagram?.nodes) ? diagram.nodes : [];
  const edges = Array.isArray(diagram?.edges) ? diagram.edges : [];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <View style={styles.container}>
      {!!diagram.title && <Text style={styles.title}>{diagram.title}</Text>}
      <View style={styles.svgWrap}>
        <Svg width="100%" height="100%" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid meet">
          {edges.map((edge, idx) => {
            const src = nodeMap.get(edge.from);
            const dst = nodeMap.get(edge.to);
            if (!src || !dst) return null;
            const midX = (src.x + dst.x) / 2;
            const midY = (src.y + dst.y) / 2;
            return (
              <G key={`edge-${idx}`}>
                <Line
                  x1={src.x}
                  y1={src.y}
                  x2={dst.x}
                  y2={dst.y}
                  stroke="#dfb7ff"
                  strokeWidth={2}
                  strokeOpacity={0.65}
                />
                {!!edge.label && (
                  <SvgText
                    x={midX}
                    y={midY - 6}
                    fill="#c9bedb"
                    fontSize={12}
                    textAnchor="middle"
                  >
                    {edge.label.slice(0, 24)}
                  </SvgText>
                )}
              </G>
            );
          })}

          {nodes.map((node) => {
            const x = Math.min(720, Math.max(80, Number(node.x) || 120));
            const y = Math.min(410, Math.max(40, Number(node.y) || 100));
            return (
              <G key={node.id}>
                <Rect
                  x={x - NODE_W / 2}
                  y={y - NODE_H / 2}
                  width={NODE_W}
                  height={NODE_H}
                  rx={10}
                  fill="#1f1b2c"
                  stroke="#dfb7ff"
                  strokeWidth={1.8}
                />
                <SvgText
                  x={x}
                  y={y + 4}
                  fill="#f4f0ff"
                  fontSize={13}
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {String(node.label || node.id).slice(0, 20)}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    padding: 12,
    justifyContent: 'center',
  },
  title: {
    color: '#dfb7ff',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  svgWrap: {
    flex: 1,
    width: '100%',
    minHeight: 200,
  },
});
